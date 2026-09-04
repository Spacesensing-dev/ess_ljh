(function () {
    'use strict';

    var anomalyRecords = {
        'CH-07': {equipment: '접속반 1-3 (CB-01-03)', channel: 'CH-07', status: '수신 중 · 주의', badge: '주의', tone: 'warning', received: '2026-05-27 10:24:08', error: '스트링 전류 편차 48.5% 감지', recommendation: 'CH-07 단자 체결 상태와 스트링 퓨즈를 현장에서 점검하고 인접 채널 전류를 비교하세요.'},
        'CH-18': {equipment: '접속반 2-1 (CB-02-01)', channel: 'CH-18', status: '수신 중 · 고장', badge: '고장', tone: 'danger', received: '2026-05-27 10:24:05', error: '스트링 전류 0.00 A 지속 감지', recommendation: 'CH-18 퓨즈 단선과 케이블 이탈 여부를 현장에서 확인한 뒤 절연 상태를 점검하세요.'}
    };

    function setText(root, selector, value) {
        var element = root.querySelector(selector);
        if (element) element.textContent = value;
    }

    function renderRecord(root, record) {
        setText(root, '[data-anomaly-title]', record.channel + ' 채널 상세');
        setText(root, '[data-anomaly-equipment]', record.equipment);
        setText(root, '[data-anomaly-channel]', record.channel);
        setText(root, '[data-anomaly-status]', record.status);
        setText(root, '[data-anomaly-received]', record.received);
        setText(root, '[data-anomaly-error]', record.error);
        setText(root, '[data-anomaly-recommendation]', record.recommendation);
        var badge = root.querySelector('[data-anomaly-badge]');
        badge.textContent = record.badge;
        badge.className = 'inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ' + (record.tone === 'danger' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700');
    }

    window.destroyCombinerAnomalyDrawer = function () { window.AppDrawer?.close('combinerAnomalyDrawer', false); };
    window.initializeCombinerAnomalyDrawer = function () {
        var page = document.getElementById('communicationsPage');
        var drawer = document.getElementById('combinerAnomalyDrawer');
        if (!page || !drawer || page.dataset.anomalyDrawerBound === 'true') return;
        page.dataset.anomalyDrawerBound = 'true';
        page.addEventListener('click', function (event) {
            var trigger = event.target.closest('[data-anomaly-open]');
            if (!trigger) return;
            var record = anomalyRecords[trigger.dataset.anomalyOpen];
            if (!record) return;
            renderRecord(drawer, record);
            window.AppDrawer?.open('combinerAnomalyDrawer', trigger);
        });
    };
    document.addEventListener('DOMContentLoaded', window.initializeCombinerAnomalyDrawer);
}());
