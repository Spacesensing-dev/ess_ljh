(function () {
    'use strict';

    var anomalyRecords = {
        'CH-07': {equipmentName: '1-3', equipmentId: 'CB-01-03', channel: 'CH-07', tone: 'warning', received: '2026-05-27 10:24:08', suffix: '07'},
        'CH-18': {equipmentName: '2-1', equipmentId: 'CB-02-01', channel: 'CH-18', tone: 'danger', received: '2026-05-27 10:24:05', suffix: '18'}
    };

    function setText(root, selector, value) {
        var element = root.querySelector(selector);
        if (element) element.textContent = value;
    }

    function renderRecord(root, record) {
        var data = root.dataset;
        var format = function (template, key, value) { return (template || '').replace('{' + key + '}', value); };
        setText(root, '[data-anomaly-title]', format(data.titleTemplate, 'channel', record.channel));
        setText(root, '[data-anomaly-equipment]', format(data.nameTemplate, 'name', record.equipmentName) + ' (' + record.equipmentId + ')');
        setText(root, '[data-anomaly-channel]', record.channel);
        setText(root, '[data-anomaly-status]', record.tone === 'danger' ? data.receivingFailure : data.receivingWarning);
        setText(root, '[data-anomaly-received]', record.received);
        setText(root, '[data-anomaly-error]', data['error' + record.suffix]);
        setText(root, '[data-anomaly-recommendation]', data['recommendation' + record.suffix]);
        var badge = root.querySelector('[data-anomaly-badge]');
        badge.textContent = record.tone === 'danger' ? data.failure : data.warning;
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
