import net from 'node:net';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

// Local integration check. Credentials never appear in command-line arguments.
const env = Object.fromEntries(readFileSync(new URL('../.env', import.meta.url), 'utf8')
    .split(/\r?\n/).filter(l => /^MQTT_\w+=/.test(l)).map(l => [l.slice(0,l.indexOf('=')),l.slice(l.indexOf('=')+1)]));
const base = process.argv[2] || 'http://127.0.0.1:8081';
const host = process.argv[3] || '127.0.0.1';
const text = value => { const b=Buffer.from(value); return Buffer.concat([Buffer.from([b.length>>8,b.length&255]),b]); };
function packet(type, body) {
    let n=body.length; const length=[];
    do { let b=n%128; n=Math.floor(n/128); length.push(b|(n ? 128 : 0)); } while(n);
    return Buffer.concat([Buffer.from([type,...length]),body]);
}
async function client(password, anonymous=false) {
    const socket=net.createConnection({host,port:1883});
    let buffer=Buffer.alloc(0); const queue=[]; const waiters=[];
    socket.on('data', chunk => {
        buffer=Buffer.concat([buffer,chunk]);
        while(buffer.length>=2) {
            let size=0, multiplier=1, i=1, b;
            do { if(i>=buffer.length) return; b=buffer[i++]; size+=(b&127)*multiplier; multiplier*=128; } while(b&128);
            if(buffer.length<i+size) return;
            const value={type:buffer[0]>>4,body:buffer.subarray(i,i+size)};
            buffer=buffer.subarray(i+size);
            if(waiters.length) waiters.shift()(value); else queue.push(value);
        }
    });
    const next=() => new Promise((resolve,reject) => {
        if(queue.length) return resolve(queue.shift());
        const deliver=value=>{clearTimeout(timer); resolve(value);};
        const timer=setTimeout(()=>{const i=waiters.indexOf(deliver); if(i>=0) waiters.splice(i,1); reject(new Error('MQTT response timeout'));},3000);
        waiters.push(deliver);
    });
    await new Promise((resolve,reject)=>{socket.once('connect',resolve); socket.once('error',reject);});
    const payload=[text('MQTT'),Buffer.from([4,anonymous ? 2 : 194,0,30]),text(`verify-${randomUUID().slice(0,12)}`)];
    if(!anonymous) payload.push(text(env.MQTT_USERNAME),text(password));
    socket.write(packet(0x10,Buffer.concat(payload)));
    const connack=await next();
    return {socket,next,connack,send:(type,body)=>socket.write(packet(type,body)),close:()=>socket.destroy()};
}
const clients=[];
try {
    const c=await client('',true); clients.push(c); assert.equal(c.connack.body[1],0);
    console.log('PASS: anonymous MQTT connection accepted');
    c.send(0x82,Buffer.concat([Buffer.from([0,1]),text('/SMEMS/#'),Buffer.from([0])]));
    assert.equal((await c.next()).type,9);
    const before=await fetch(`${base}/api/test/mqtt`).then(r=>r.json());
    assert.equal(before.state,'SUBSCRIBED');
    const marker=randomUUID();
    const topics=['DAT/SM-TEST-01/PCS','DAT/SM-TEST-01/EDGE','DAT/SM-TEST-01/METER','EVT/SM-TEST-01/EDGE'].map(t=>`/SMEMS/DTS/${t}`);
    for(const topic of topics) {
        const payload=JSON.stringify({source:'local-broker-verification',marker,topic});
        c.send(0x30,Buffer.concat([text(topic),Buffer.from(payload)]));
        const received=await c.next(); assert.equal(received.type,3);
        assert.ok(received.body.includes(Buffer.from(marker)));
    }
    let state;
    for(let i=0;i<30;i++) {
        state=await fetch(`${base}/api/test/mqtt`).then(r=>r.json());
        if(topics.every(t=>state.messages.some(m=>m.topic===t && m.payload.includes(marker)))) break;
        await new Promise(r=>setTimeout(r,100));
    }
    assert.ok(topics.every(t=>state.messages.some(m=>m.topic===t && m.payload.includes(marker))));
    console.log('PASS: all four topics delivered through Mosquitto to ESS API');
    // Explicit option only: tests must use an isolated registry directory, never the real initial registration.
    const registrationMode = process.argv[4];
    if (registrationMode) {
        assert.ok(['new','existing'].includes(registrationMode));
        const exchange = async (kind, expected) => {
            const request = `/SMEMS/DTS/${kind}/SM-TEST-01/PLANT`;
            const response = request.replace('/DTS/','/STD/');
            c.send(0x30,Buffer.concat([text(request),Buffer.from('{}')]));
            for(let i=0;i<10;i++) {
                const p = await c.next();
                assert.equal(p.type,3);
                const size=p.body.readUInt16BE(0);
                if(p.body.subarray(2,2+size).toString()!==response) continue;
                assert.deepEqual(JSON.parse(p.body.subarray(2+size).toString()),expected);
                return;
            }
            throw new Error('Registration response missing');
        };
        await exchange('CHK',{available:registrationMode==='new'});
        await exchange('REG',{registered:registrationMode==='new'});
        await exchange('CHK',{available:false});
        await exchange('REG',{registered:false});
        console.log(`PASS: CHK/REG ${registrationMode} registration and duplicate rejection`);
    }
    c.send(0x30,Buffer.concat([text('/UNAUTHORIZED/DTS/DAT/SM-TEST-01/PCS'),Buffer.from(marker)]));
    if (before.allTopics) {
        const received=await c.next();
        assert.equal(received.type,3);
        assert.ok(received.body.includes(Buffer.from(marker)));
        console.log('PASS: arbitrary topic delivered in temporary all-topics mode');
    } else {
        await assert.rejects(c.next(),/MQTT response timeout/);
        console.log('PASS: unauthorized topic not delivered');
    }
    assert.equal((await fetch(`${base}/test`)).status,200);
    console.log('PASS: /test page reachable; payloads are synthetic test data, not field telemetry');
} finally { clients.forEach(c=>c.close()); }

