const status = document.querySelector('#status');
const cards = new Map();
const states = {
    CONFIG_REQUIRED: '.env에 SPEMS_BROKER_URI를 입력하고 앱을 다시 시작하세요.',
    CONFIG_ERROR: '브로커 주소 형식을 확인하세요.',
    CONNECTING: '브로커 연결 중', SUBSCRIBING: '토픽 구독 중', SUBSCRIBED: '구독 완료',
    DISCONNECTED: '연결 끊김 · 재연결 대기', MQTT_ERROR: '연결 또는 구독 실패'
};

function renderMessage(message) {
    let card = cards.get(message.topic);
    if (!card) {
        const section = document.createElement('article');
        section.className = 'panel topic-card';
        const title = document.createElement('h3');
        title.textContent = message.topic.split('/').pop() || message.topic;
        const path = document.createElement('code');
        path.className = 'topic-path';
        path.textContent = message.topic;
        card = {section, time: document.createElement('time'), json: document.createElement('pre')};
        card.json.className = 'json-block';
        card.json.tabIndex = 0;
        section.append(title, path, card.time, card.json);
        document.querySelector('#topics').append(section);
        cards.set(message.topic, card);
    }
    if (card.time.dateTime === message.receivedAt && card.payload === message.payload) return;
    card.time.dateTime = message.receivedAt;
    card.time.textContent = '마지막 수신 ' + new Date(message.receivedAt).toLocaleString('ko-KR');
    card.payload = message.payload;
    try {
        card.json.textContent = JSON.stringify(JSON.parse(message.payload), null, 2);
    } catch {
        card.json.textContent = message.payload;
    }
}

async function refresh() {
    try {
        const response = await fetch('/api/test/spems', {cache:'no-store'});
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const data = await response.json();
        status.dataset.state = data.state;
        status.textContent = (states[data.state] ?? data.state) + (data.state === 'MQTT_ERROR' ? ' · MQTT 코드 ' + data.reasonCode : '');
        document.querySelector('#filter').textContent = data.filter;
        document.querySelector('#empty').hidden = data.messages.length > 0;
        const current = new Set(data.messages.map(message => message.topic));
        for (const [topic, card] of cards) {
            if (!current.has(topic)) { card.section.remove(); cards.delete(topic); }
        }
        data.messages.forEach(renderMessage);
    } catch (error) {
        status.dataset.state = 'FETCH_ERROR';
        status.textContent = '수신 상태 조회 실패 · ' + error.message;
    } finally {
        setTimeout(refresh, 2000);
    }
}
refresh();
