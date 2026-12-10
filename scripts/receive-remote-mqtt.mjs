import net from 'node:net';
import {randomUUID} from 'node:crypto';
import {mkdirSync, writeFileSync} from 'node:fs';

// Read-only MQTT 3.1.1 probe; optional username, no password. Never publishes application messages.
const host = process.argv[2] || 'tredio.iptime.org';
const port = Number(process.argv[3] || 1883);
const plant = process.argv[4] || 'SM-TEST-01';
const username = process.argv[5] || '';
const authLabel = username ? 'Username-only' : 'Anonymous';
if (!/^[A-Za-z0-9_-]{1,128}$/.test(plant)) throw new Error('Invalid plant ID');
const topics = ['DAT/'+plant+'/PCS','DAT/'+plant+'/EDGE','DAT/'+plant+'/METER','EVT/'+plant+'/EDGE'].map(t=>'/SMEMS/DTS/'+t);
const evidence = new URL('../infra/mqtt/local/remote-receive.json',import.meta.url);
mkdirSync(new URL('../infra/mqtt/local/',import.meta.url),{recursive:true});
const result={host,port,plant,startedAt:new Date().toISOString(),connected:false,subscriptions:[],messages:[],count:0};
const string = value => { const b=Buffer.from(value); return Buffer.concat([Buffer.from([b.length>>8,b.length&255]),b]); };
function packet(header,body) {
    let n=body.length; const len=[];
    do { const b=n%128; n=Math.floor(n/128); len.push(b|(n?128:0)); } while(n);
    return Buffer.concat([Buffer.from([header,...len]),body]);
}
let done=false,buffer=Buffer.alloc(0),ping,receiveTimer;
const socket=net.createConnection({host,port});
const handshake=setTimeout(()=>finish('Connection/handshake timeout',1),15000);
function finish(reason,code=0) {
    if(done)return; done=true;
    clearTimeout(handshake); clearTimeout(receiveTimer); clearInterval(ping);
    result.finishedAt=new Date().toISOString(); result.outcome=reason;
    writeFileSync(evidence,JSON.stringify(result,null,2));
    if(socket.writable) socket.end(Buffer.from([0xe0,0]));
    socket.destroy(); console.log(reason); console.log(`Messages received: ${result.count}; evidence: infra/mqtt/local/remote-receive.json`);
    process.exitCode=code;
}
socket.on('error',e=>finish(`Connection error: ${e.code || e.message}`,1));
socket.on('close',()=>{if(!done)finish('Broker closed connection',1);});
socket.on('connect',()=>{
    console.log(`TCP connected: ${host}:${port}`);
    socket.write(packet(0x10,Buffer.concat([string('MQTT'),Buffer.from([4,username ? 130 : 2,0,30]),string('ess-probe-'+randomUUID().slice(0,10)),...(username ? [string(username)] : [])])));
});
socket.on('data',chunk=>{
    buffer=Buffer.concat([buffer,chunk]);
    while(buffer.length>=2 && !done) {
        let length=0,multiplier=1,i=1,b;
        do {
            if(i>=buffer.length)return;
            if(i>4)return finish('Invalid MQTT remaining length',1);
            b=buffer[i++]; length+=(b&127)*multiplier; multiplier*=128;
        } while(b&128);
        if(length>1048576)return finish('Message exceeded 1 MiB probe limit',1);
        if(buffer.length<i+length)return;
        const header=buffer[0],body=buffer.subarray(i,i+length); buffer=buffer.subarray(i+length);
        const type=header>>4;
        if(type===2) {
            if(body.length!==2)return finish('Invalid CONNACK',1);
            result.connack=body[1];
            if(body[1]!==0)return finish(`${authLabel} MQTT connection rejected: CONNACK ${body[1]}`,1);
            result.connected=true; console.log(`${authLabel} MQTT connection accepted`);
            socket.write(packet(0x82,Buffer.concat([Buffer.from([0,1]),...topics.flatMap(t=>[string(t),Buffer.from([0])])])));
            ping=setInterval(()=>socket.write(Buffer.from([0xc0,0])),10000);
        } else if(type===9) {
            if(body.length!==6 || body.readUInt16BE(0)!==1)return finish('Unexpected SUBACK',1);
            clearTimeout(handshake);
            result.subscriptions=topics.map((topic,index)=>({topic,code:body[index+2]}));
            console.log(JSON.stringify({subscriptions:result.subscriptions}));
            if(result.subscriptions.every(s=>s.code===128))return finish('All subscriptions rejected',1);
            console.log('Listening for 120 seconds; QoS 0, clean session, exact topics only');
            receiveTimer=setTimeout(()=>finish('Receive window completed'),120000);
        } else if(type===3) {
            if(body.length<2)return finish('Invalid PUBLISH',1);
            const size=body.readUInt16BE(0),qos=(header>>1)&3;
            if(body.length<2+size+(qos?2:0))return finish('Invalid PUBLISH body',1);
            const topic=body.subarray(2,2+size).toString();
            if(!topics.includes(topic))return finish('Unexpected topic',1);
            const payload=body.subarray(2+size+(qos?2:0)).toString();
            const message={topic,receivedAt:new Date().toISOString(),retained:Boolean(header&1),payload};
            result.count++;
            result.messages=result.messages.filter(m=>m.topic!==topic); result.messages.push(message);
            let parsed; try {parsed=JSON.parse(payload);} catch {}
            console.log(JSON.stringify({topic,receivedAt:message.receivedAt,retained:message.retained,bytes:Buffer.byteLength(payload),measured_at:parsed?.measured_at,soc:parsed?.soc,keys:parsed && typeof parsed==='object'?Object.keys(parsed).slice(0,12):[]}));
            if(qos===1)socket.write(packet(0x40,body.subarray(2+size,4+size)));
        }
    }
});
