import {inspect} from './test-validation.mjs';
const $ = id => document.getElementById(id);
let specs = [], rows = [];
function render() {
    $('values').replaceChildren();
    const query = $('search').value.toLowerCase();
    rows.filter(r => `${r.key} ${r.label}`.toLowerCase().includes(query)).forEach(r => {
        const tr = document.createElement('tr');
        [r.key, r.label, r.value === undefined ? '—' : typeof r.value === 'string' ? r.value : JSON.stringify(r.value), r.status, r.rule].forEach(value => {
            const td = document.createElement('td'); const pre = document.createElement('pre'); pre.textContent = value; td.append(pre); tr.append(td);
        });
        $('values').append(tr);
    });
}
function validate() {
    try {
        rows = inspect(specs[Number($('topic').value)], JSON.parse($('payload').value));
        const warnings = rows.filter(r => r.status !== '형식 일치').length;
        $('status').textContent = `${rows.length}개 필드 · 형식 일치 ${rows.length-warnings}개 · 확인 필요 ${warnings}개 (실제 수신 검증 아님)`;
    } catch (error) { rows = []; $('status').textContent = `점검 실패: ${error.message}`; }
    render();
}
async function load() {
    $('load').disabled = true;
    try {
        const response = await fetch('/assets/data/mqtt-spec.json', {cache:'no-store'});
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const index = Number($('topic').value || 0);
        specs = await response.json();
        if (!$('topic').options.length) specs.forEach((s,i) => { const o=document.createElement('option'); o.value=i; o.textContent=s.topic; $('topic').append(o); });
        $('payload').value = JSON.stringify(specs[index].sample, null, 2);
        $('source').textContent = `출처: 규격서 원본 예시 · HTTP ${response.status} · 조회 ${new Date().toLocaleTimeString('ko-KR')} · 장비 수신값 아님`;
        $('topic').disabled = false; $('validate').disabled = false; validate();
    } catch(error) { rows=[]; render(); $('payload').value=''; $('status').textContent=`예시 조회 실패: ${error.message}`; }
    finally { $('load').disabled=false; }
}
$('load').addEventListener('click',load);
$('topic').addEventListener('change',() => { $('payload').value=''; rows=[]; render(); $('source').textContent='토픽이 변경되었습니다. 예시를 불러오거나 수신 JSON을 입력하세요.'; $('status').textContent=''; });
$('validate').addEventListener('click',validate);
$('payload').addEventListener('input',() => { rows=[]; render(); $('status').textContent='입력 변경됨 — 다시 점검하세요.'; $('source').textContent='사용자 입력 · 실제 수신 출처는 별도 확인 필요'; });
$('search').addEventListener('input',render);
load();

let liveMessages = [];
const storageStatus = $('storage-state');
const toggle = $('storage-toggle');
let savingChange = false;
function displaySetting(enabled) {
    toggle.dataset.enabled = String(enabled);
    toggle.textContent = enabled ? 'DB 저장 끄기' : 'DB 저장 켜기';
    toggle.disabled = false;
}
toggle.addEventListener('click', async () => {
    savingChange = true;
    toggle.disabled = true;
    try {
        const response = await fetch('/api/test/mqtt/storage', {
            method:'PUT', headers:{'Content-Type':'application/json'},
            body:JSON.stringify({enabled:toggle.dataset.enabled !== 'true'})
        });
        if (!response.ok) throw new Error(response.status === 403 ? 'localhost에서 변경하세요.' : 'HTTP ' + response.status);
        const setting = await response.json();
        displaySetting(setting.enabled);
        $('storage-feedback').textContent = setting.enabled ? '새 수신분을 저장합니다.' : '새 수신분은 화면에서만 확인합니다.';
    } catch (error) {
        $('storage-feedback').textContent = '저장 설정 변경 실패 · ' + error.message;
    } finally {
        savingChange = false;
    }
});
function showLive() {
    const message=liveMessages.find(m=>m.topic===$('live-topic').value);
    const known=message && specs.some(s=>s.topic.replace('{PLANT_ID}',message.topic.split('/')[4])===message.topic);
    $('live-load').disabled=!known;
    if(!message) { $('live-info').textContent='선택한 토픽의 수신 데이터가 없습니다.'; $('live-json').textContent=''; return; }
    const seconds=Math.max(0,Math.floor((Date.now()-Date.parse(message.receivedAt))/1000));
    $('live-info').textContent=`${message.topic}\n서버 수신: ${message.receivedAt} · ${seconds}초 경과 · QoS ${message.qos} · Retain ${message.retained}${message.topic.includes('/DAT/') && seconds>=300 ? '\n주의: 해당 DAT 토픽 5분 이상 무수신' : ''}\n수신 시각은 장비 측정 시각(measured_at)과 다릅니다.${message.retained ? ' 보관 메시지이므로 최신 측정값인지 확인하세요.' : ''}`;
    try { $('live-json').textContent=JSON.stringify(JSON.parse(message.payload),null,2); }
    catch { $('live-json').textContent=`일반 텍스트 (JSON 아님)\n${message.payload}`; }
}
async function pollMqtt() {
    try {
        const response=await fetch('/api/test/mqtt',{cache:'no-store'});
        if(!response.ok) throw new Error(`HTTP ${response.status}`);
        const data=await response.json();
        const storage = data.storage;
        if (storage && !savingChange) displaySetting(storage.enabled);
        storageStatus.textContent = storage?.enabled
            ? `DB 저장 ${storage.savedMessages}건 · 실패 ${storage.failedMessages}건 · 대기 ${storage.pendingMessages}건 · 큐 제외 ${storage.droppedMessages}건${storage.lastError ? ` · 오류 ${storage.lastError}` : ''} (앱 시작 이후 PCS·EDGE 메시지 기준)`
            : 'DB 적재 비활성';
        const names={DISABLED:'비활성 — MQTT_ENABLED 설정 필요',CONFIG_REQUIRED:'접속 주소·계정·발전소 ID 설정 필요',CONNECTING:'연결 시도 중',SUBSCRIBING:'토픽 구독 중',SUBSCRIBED:'구독 완료',DISCONNECTED:'연결 끊김 — 재연결 대기',CONNECTION_OR_SUBSCRIPTION_ERROR:'연결 또는 구독 오류 — 설정·계정·권한 확인',CONFIG_ERROR:'설정 오류'};
        $('mqtt-state').dataset.state = data.state;
        $('mqtt-state').textContent=`${names[data.state] || data.state} · 브로커 연결 ${data.connected ? '성공':'없음'} · 수신 ${data.receivedCount}건 · 제외 ${data.rejectedCount}건${data.reasonCode ? ` · MQTT 오류 코드 ${data.reasonCode}`:''}`;
        const selected=$('live-topic').value;
        $('live-topic').replaceChildren();
        for(const topic of data.topics) { const option=document.createElement('option'); option.value=topic; option.textContent=topic; $('live-topic').append(option); }
        if(data.topics.includes(selected)) $('live-topic').value=selected;
        liveMessages=data.messages; showLive();
    } catch(error) { liveMessages=[]; storageStatus.textContent='DB 적재 상태 조회 실패'; $('mqtt-state').dataset.state='FETCH_ERROR'; $('mqtt-state').textContent=`수신 상태 조회 실패: ${error.message}`; showLive(); }
    finally { if(!document.hidden) mqttTimer=setTimeout(pollMqtt,2000); }
}
let mqttTimer;
$('live-topic').addEventListener('change',showLive);
$('live-load').addEventListener('click',()=>{
    const message=liveMessages.find(m=>m.topic===$('live-topic').value);
    if(!message) return;
    const parts=message.topic.split('/');
    const index=specs.findIndex(s=>{const p=s.topic.split('/'); return p[2]===parts[2] && p[3]===parts[3] && p[5]===parts[5];});
    if(index<0) return;
    $('topic').value=index; $('payload').value=message.payload;
    $('source').textContent=`출처: 실제 MQTT 수신 ${message.topic} · 서버 수신 ${message.receivedAt}`; validate();
});
document.addEventListener('visibilitychange',()=>{clearTimeout(mqttTimer); if(!document.hidden) pollMqtt();});
pollMqtt();
