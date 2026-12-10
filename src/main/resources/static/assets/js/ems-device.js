import {devices, examplePoints, examplePowerFlow} from './ems-device-config.js';
import {delayMs, mountCharts, number, timestamp, windowMs} from './ems-device-charts.js';

const page = document.querySelector('.device-page');
const device = devices[page.dataset.device];
const example = examplePoints(page.dataset.device);
const isPlant = page.dataset.device === 'plant';
const source = document.querySelector('#device-source');
const status = document.querySelector('#device-status');
const updateCharts = mountCharts(document.querySelector('#device-charts'), device.charts);
const measurements = new Map();
const receptions = [];
const clock = new Intl.DateTimeFormat('ko-KR', {timeZone: 'Asia/Seoul', dateStyle: 'short', timeStyle: 'medium', hourCycle: 'h23'});
const decimal = new Intl.NumberFormat('ko-KR', {maximumFractionDigits: 3});
const brokerLabels = {CONNECTING: '브로커 연결 중', SUBSCRIBING: '토픽 구독 중',
    DISCONNECTED: '브로커 연결 끊김', MQTT_ERROR: 'MQTT 연결 또는 구독 오류',
    CONFIG_REQUIRED: '사내 브로커 접속 설정 필요', CONFIG_ERROR: '브로커 주소 설정 오류'};
let latest;
let brokerState;
let lastMessage;
let flow;
let apiError = false;
document.querySelector('#device-name').textContent = device.name;

function reading(label, read) {
    const root = document.createElement('div');
    const title = document.createElement('dt');
    const value = document.createElement('dd');
    title.textContent = label;
    root.append(title, value);
    document.querySelector('#device-readings').append(root);
    return point => { value.textContent = read(point) ?? '—'; };
}

const displayTime = time => Number.isFinite(time) ? clock.format(time) : null;
const readings = [
    ...device.readings.map(({key, label, unit}) => reading(label, point => {
        const value = number(point?.values[key]);
        return value === null ? null : decimal.format(value) + ' ' + unit;
    })),
    reading('측정 시각 (KST)', point => displayTime(point?.time)),
    reading('서버 수신 시각 (KST)', point => source.value === 'live' ? displayTime(point?.received) : null)
];
if (page.dataset.device === 'edge') {
    readings.push(reading('마지막 아크 감지 (KST)', point => displayTime(timestamp(point?.values.last_arc_detected_at))));
}

function renderStatus() {
    let state = '';
    let text = '수신 상태 확인 중…';
    if (source.value === 'example') {
        state = 'example';
        text = '시뮬레이션 예시 데이터';
    } else if (apiError || (brokerState && brokerState !== 'SUBSCRIBED')) {
        state = 'error';
        text = apiError ? '수신 상태 조회 실패' : brokerLabels[brokerState] ?? brokerState;
        if (latest) text += ' · 마지막 수신값 표시';
    } else if (brokerState === 'SUBSCRIBED') {
        state = 'SUBSCRIBED';
        text = '구독 완료 · 이 장비의 첫 메시지 대기 중';
        if (latest) {
            const delayed = Number.isFinite(latest.received) && Date.now() - latest.received > delayMs;
            state = delayed ? 'delayed' : 'SUBSCRIBED';
            text = delayed ? '수신 지연 · 마지막 수신값 표시' : '장비 메시지 수신 중';
        }
    }
    status.dataset.state = state;
    if (status.textContent !== text) status.textContent = text;
}

function renderData() {
    const demo = source.value === 'example';
    const snapshot = demo ? example.at(-1) : latest;
    const points = demo ? example : [...measurements.values()].sort((a, b) => a.time - b.time);
    readings.forEach(update => update(snapshot));
    updateCharts(points, snapshot?.values, demo ? example.map(point => point.received) : receptions,
        demo && isPlant ? examplePowerFlow() : flow);
}

function parseValues(message) {
    try {
        const parsed = JSON.parse(message?.payload);
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
        return {};
    }
}

const flowFields = [
    ['PV', 'pv_active_power', 'pv'], ['PCS', 'pcs_active_power', 'pcs'],
    ['METER', 'meter_active_power', 'meter'], ['PLANT', 'load_power', 'load']
];

function updateFlow(messages) {
    // 최신 토픽 네 개가 잠시 어긋나면 마지막으로 동기화된 측정값과 시각을 유지한다.
    const prefix = page.dataset.topic.slice(0, -'PLANT'.length);
    const current = {time: latest?.time};
    if (!latest) {
        const cleared = flow !== undefined;
        flow = undefined;
        return cleared;
    }
    if (!Number.isFinite(current.time)) return false;
    for (const [topic, field, key] of flowFields) {
        const values = topic === 'PLANT' ? latest.values
            : parseValues(messages.find(message => message.topic === prefix + topic));
        if (timestamp(values.measured_at) !== current.time || !Number.isFinite(values[field])) return false;
        current[key] = values[field];
    }
    const changed = Object.keys(current).some(key => current[key] !== flow?.[key]);
    flow = current;
    return changed;
}

function observe(message) {
    if (!message) {
        if (!lastMessage) return false;
        lastMessage = latest = undefined;
        measurements.clear();
        receptions.length = 0;
        return true;
    }
    if (lastMessage?.receivedAt === message.receivedAt && lastMessage?.payload === message.payload) return false;
    lastMessage = message;
    const values = parseValues(message);
    const point = {values, time: timestamp(values.measured_at), received: timestamp(message.receivedAt)};
    latest = point;
    if (Number.isFinite(point.received) && receptions.at(-1) !== point.received) {
        receptions.push(point.received);
        const cutoff = point.received - windowMs;
        while (receptions[0] < cutoff || receptions.length > 1200) receptions.shift();
    }
    if (Number.isFinite(point.time)) {
        measurements.set(point.time, point);
        const cutoff = Math.max(...measurements.keys()) - windowMs;
        for (const time of measurements.keys()) {
            if (time < cutoff) measurements.delete(time);
        }
        if (measurements.size > 1200) measurements.delete(Math.min(...measurements.keys()));
    }
    return true;
}

async function refresh() {
    let changed = false;
    try {
        const response = await fetch('/api/test/spems', {cache: 'no-store'});
        if (!response.ok) throw new Error();
        const snapshot = await response.json();
        changed = observe(snapshot.messages.find(message => message.topic === page.dataset.topic));
        if (isPlant && updateFlow(snapshot.messages)) changed = true;
        brokerState = snapshot.state;
        apiError = false;
    } catch {
        apiError = true;
    } finally {
        setTimeout(refresh, 2000);
    }
    if (changed && source.value === 'live') renderData();
    renderStatus();
}

source.addEventListener('change', () => {
    renderData();
    renderStatus();
});
renderData();
refresh();
