import {createEquipmentCharts} from './ems-equipment-charts.js';

const prefix = '/SSEMS/DTS/DAT/TEST001/';
const windowMs = 10 * 60_000;
const fields = [
    ['PV', 'pv_active_power', '태양광', 'kW', '#7fe2c7'],
    ['PCS', 'pcs_active_power', 'PCS 실측', 'kW', '#94baff'],
    ['PCS', 'target_power', 'PCS 목표', 'kW', '#c9cce4'],
    ['METER', 'meter_active_power', '계통', 'kW', '#e9a1cc'],
    ['PLANT', 'load_power', '부하', 'kW', '#f3c58c'],
    ['BMS', 'soc', 'SOC', '%', '#c1a4ff'],
    ['BMS', 'soh', 'SOH', '%', '#7fe2c7']
];
const source = document.querySelector('#source');
const connectionLabel = document.querySelector('#connection');
const summaries = new Map(Array.from(document.querySelectorAll('[data-reading]'),
    element => [element.dataset.reading, element]));
const number = new Intl.NumberFormat('ko-KR', {maximumFractionDigits:6});
const clock = new Intl.DateTimeFormat('ko-KR', {timeZone:'Asia/Seoul', hour12:false,
    hour:'2-digit', minute:'2-digit', second:'2-digit'});
const latest = new Map();
const updateEquipment = createEquipmentCharts(document.getElementById('equipment'));
const history = new Map();
let connection = '수신 상태 확인 중…';
let brokerState = '';
let receivedTopicCount = null;
const chart = id => echarts.init(document.getElementById(id));
const power = chart('power-chart'), battery = chart('battery-chart');
const resize = new ResizeObserver(() => { power.resize(); battery.resize(); });
resize.observe(power.getDom());
resize.observe(battery.getDom());

// 명세의 정상 예시 한 시점. 실시간 버퍼와 독립적으로 표시한다.
const sampleTime = Date.parse('2026-11-20T09:00:00+09:00');
const example = new Map(Object.entries({
    PV:{pv_active_power:22,pv_voltage:620,pv_current:37,daily_energy:135}, PCS:{pcs_active_power:50,target_power:50},
    METER:{meter_active_power:8,daily_import_energy:30,daily_export_energy:12},
    PLANT:{load_power:80,daily_load_energy:400}, BMS:{soc:76.5,soh:96,min_cell_voltage:3.30,avg_cell_voltage:3.32,max_cell_voltage:3.34},
    EDGE:{arc_sensor_health:true,arc_alarm_latched:false}
}).map(([topic, values]) => [topic, {values, time:sampleTime, received:null}]));

function observe(message) {
    if (!message.topic.startsWith(prefix)) return;
    const topic = message.topic.slice(prefix.length);
    if (!example.has(topic) || latest.get(topic)?.received === message.receivedAt) return;
    let values;
    try { values = JSON.parse(message.payload); } catch { values = null; }
    const time = Date.parse(values?.measured_at);
    const point = {time, values:values ?? {}, received:message.receivedAt};
    latest.set(topic, point);
    if (!Number.isFinite(time)) return;
    if (!history.has(topic)) history.set(topic, new Map());
    const points = history.get(topic);
    points.set(time, point);
    const cutoff = Math.max(...points.keys()) - windowMs;
    for (const key of points.keys()) if (key < cutoff) points.delete(key);
    if (points.size > 1200) points.delete(Math.min(...points.keys()));
}

function renderChart(instance, metrics, samples, unit) {
    let hasReading = false;
    const series = metrics.map(([topic, key, name,, color]) => {
        const data = [];
        let previous;
        for (const point of samples.get(topic) ?? []) {
            // 5초 주기에서 장시간 끊긴 두 측정점을 선으로 잇지 않는다.
            if (previous !== undefined && point.time - previous > 15000) data.push([previous + 1, null]);
            const value = point.values[key];
            if (Number.isFinite(value)) hasReading = true;
            data.push([point.time, Number.isFinite(value) ? value : null]);
            previous = point.time;
        }
        return {name, type:'line', data, symbol:'circle', symbolSize:5, connectNulls:false,
            itemStyle:{color}, lineStyle:{type:key === 'target_power' ? 'dashed' : 'solid'}};
    });
    const hint = document.getElementById(instance.getDom().id + '-hint');
    hint.hidden = hasReading;
    if (!hasReading) {
        hint.textContent = metrics.some(([topic]) => samples.has(topic))
            ? '토픽 수신됨 · 측정 시각과 숫자 필드를 확인하세요'
            : '이 그래프의 측정 데이터 수신 대기 중';
    }
    instance.setOption({
        animation:false, grid:{left:46,right:18,top:63,bottom:32},
        textStyle:{color:'#c8cee2',fontFamily:'system-ui, sans-serif'},
        legend:{type:'scroll',top:10,textStyle:{color:'#dce0ef'},pageTextStyle:{color:'#c8cee2'},
            pageIconColor:'#b3a5ff',pageIconInactiveColor:'#60677e'},
        tooltip:{trigger:'item',renderMode:'richText',backgroundColor:'#22283c',borderColor:'#56637d',
            textStyle:{color:'#f1f3ff'},
            formatter:p => clock.format(p.value[0]) + ' · ' + p.seriesName + '  ' + p.value[1] + ' ' + unit},
        xAxis:{type:'time',axisLine:{lineStyle:{color:'#4b5268'}},
            axisLabel:{color:'#b5bfd5',formatter:value => clock.format(value),hideOverlap:true}},
        yAxis:{type:'value',name:unit,nameTextStyle:{color:'#b5bfd5'},axisLabel:{color:'#b5bfd5'},
            splitLine:{lineStyle:{color:'rgba(186,198,240,.13)'}}, ...(unit === '%' ? {min:0,max:100} : {})},
        series
    });
}

function render() {
    const demo = source.value === 'example';
    const rows = demo ? example : latest;
    updateEquipment(rows);
    const samples = new Map();
    for (const [topic, point] of rows) samples.set(topic, demo ? [point] :
        [...(history.get(topic)?.values() ?? [])].sort((a,b) => a.time-b.time));
    connectionLabel.dataset.state = demo ? 'example' : brokerState;
    let status = connection;
    if (receivedTopicCount !== null && brokerState) {
        status += ' · 서버 수신 토픽 ' + receivedTopicCount + '개';
        if (receivedTopicCount > 0) status += ' · 모니터링 대상 ' + rows.size + '/6';
        else if (brokerState === 'SUBSCRIBED') status += ' · 첫 메시지 대기 중';
    }
    connectionLabel.textContent = demo ? '명세서 정상 예시 · 단일 측정점' : status;
    renderChart(power,fields.filter(f => f[3] === 'kW'),samples,'kW');
    renderChart(battery,fields.filter(f => f[3] === '%'),samples,'%');
    const table = document.querySelector('#values');
    const body = document.createDocumentFragment();
    for (const [topic,key,,unit] of fields) {
        const p = rows.get(topic);
        const summary = summaries.get(key);
        if (summary) summary.textContent = Number.isFinite(p?.values[key]) ? number.format(p.values[key]) : '—';
        const row = body.appendChild(document.createElement('tr'));
        for (const value of [topic,key,Number.isFinite(p?.values[key]) ? p.values[key]+' '+unit : '—',
            Number.isFinite(p?.time) ? clock.format(p.time) : '—',p?.received ? clock.format(new Date(p.received)) : '—']) {
            row.appendChild(document.createElement('td')).textContent = value;
        }
    }
    table.replaceChildren(body);
    const contributors = ['PV','PCS','METER','PLANT'].map(t => rows.get(t));
    const powers = contributors.map((p,i) => p?.values[['pv_active_power','pcs_active_power','meter_active_power','load_power'][i]]);
    const aligned = contributors.every(p => Number.isFinite(p?.time) && p.time === contributors[0].time);
    document.querySelector('#balance').textContent = aligned && powers.every(Number.isFinite)
        ? '태양광 + PCS + 계통 = ' + Number((powers[0]+powers[1]+powers[2]).toFixed(6))+' kW · 부하 실측 '+powers[3]+' kW'
        : '전력 합계 비교 · 같은 측정 시각의 네 값 대기 중';
    const edge = rows.get('EDGE');
    const e = edge?.values;
    const edgeStatus = e?.arc_sensor_health === false ? '센서 장애 · 아크 판정 불가' :
        e?.arc_sensor_health === true && typeof e.arc_alarm_latched === 'boolean'
            ? (e.arc_alarm_latched ? '아크 경보 유지 중' : '센서 정상 · 유지 중인 경보 없음') : '상태 대기 중';
    const delayed = !demo && edge && Date.now()-Date.parse(edge.received)>15000;
    document.querySelector('#edge').textContent = 'EDGE · '+(delayed ? '수신 지연 · 마지막 상태: ' : '')+edgeStatus;
}

async function refresh() {
    try {
        const response = await fetch('/api/test/spems',{cache:'no-store'});
        if (!response.ok) throw new Error();
        const result = await response.json();
        // 서버는 토픽별 최신 메시지를 반환한다. 서버 재시작 등으로 사라진 값도 화면에 반영한다.
        const snapshotTopics = new Set(result.messages.map(message => message.topic));
        receivedTopicCount = snapshotTopics.size;
        for (const topic of latest.keys()) {
            if (!snapshotTopics.has(prefix + topic)) {
                latest.delete(topic);
                history.delete(topic);
            }
        }
        result.messages.forEach(observe);
        brokerState = result.state;
        const states = {SUBSCRIBED:'구독 완료',CONNECTING:'연결 시도 중',DISCONNECTED:'브로커 연결 끊김',
            SUBSCRIBING:'구독 중',MQTT_ERROR:'MQTT 오류 '+result.reasonCode,CONFIG_REQUIRED:'접속 설정 필요',CONFIG_ERROR:'접속 설정 오류'};
        connection = states[result.state] ?? result.state;
    } catch { brokerState = ''; connection = '수신 상태 조회 실패'; }
    render();
    setTimeout(refresh,2000);
}
source.addEventListener('change',render);
refresh();
