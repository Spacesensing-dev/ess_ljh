(function () {
    'use strict';

    var chart = null;
    var observer = null;

    function actionFor(button) {
        if (button.querySelector('.fa-chart-line, .fa-chart-column')) return 'trend';
        if (button.querySelector('.fa-eye, .fa-arrow-up-right-from-square, .fa-up-right-from-square')) return 'detail';
        return null;
    }

    function escapeHtml(value) {
        return String(value).replace(/[&<>"']/g, function (character) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[character]; });
    }

    function prepareButtons(root) {
        (root || document).querySelectorAll('table button').forEach(function (button) {
            var action = button.dataset.tableAction || actionFor(button);
            if (!action) return;
            var externalIcon = button.querySelector('.fa-arrow-up-right-from-square, .fa-up-right-from-square');
            if (externalIcon) externalIcon.className = 'fa-solid fa-eye';
            button.disabled = false;
            button.dataset.tableAction = action;
            button.dataset.drawerTarget = 'tableActionDrawer';
            button.setAttribute('aria-haspopup', 'dialog');
            button.setAttribute('aria-expanded', 'false');
            button.setAttribute('aria-controls', 'tableActionDrawer');
            button.classList.add('rounded-lg', 'p-1.5', 'transition', 'focus-visible:outline-none', 'focus-visible:ring-2', 'focus-visible:ring-brand/40');
        });
    }

    function rowFields(trigger, drawer) {
        var row = trigger.closest('tr');
        var table = trigger.closest('table');
        var fallbackHeading = drawer.dataset.fallbackHeading || 'Details';
        var itemLabel = drawer.dataset.itemLabel || 'Item {index}';
        var headings = Array.from(table?.querySelectorAll('thead th') || []).map(function (cell) { return cell.textContent.trim() || fallbackHeading; });
        return Array.from(row?.cells || []).slice(0, -1).map(function (cell, index) {
            var visibleText = typeof cell.innerText === 'string' ? cell.innerText : cell.textContent;
            return {label: headings[index] || itemLabel.replace('{index}', index + 1), value: visibleText.trim().replace(/\s+/g, ' ') || '-'};
        });
    }

    function primaryLabel(trigger, fields, drawer) {
        var fallback = drawer.dataset.selectedItem || 'Selected Item';
        var label = trigger.getAttribute('aria-label') || fields[0]?.value || fallback;
        return label.replace(/^\s*View\s+/i, '').replace(/\s*(details?|trend|상세|상세 보기|추이|추이 보기).*$/i, '').trim() || fields[0]?.value || fallback;
    }

    function deterministicValues(seedText) {
        var seed = Array.from(seedText).reduce(function (sum, character) { return (sum * 31 + character.charCodeAt(0)) % 997; }, 17);
        return Array.from({length: 12}, function (_, index) { return 42 + ((seed + index * 17 + index * index * 3) % 47); });
    }

    function renderTrend(drawer, label) {
        var values = deterministicValues(label);
        var element = drawer.querySelector('#tableActionTrendChart');
        if (chart && !chart.isDisposed()) chart.dispose();
        if (observer) observer.disconnect();
        chart = null;
        if (element && window.echarts) {
            chart = window.echarts.init(element, null, {renderer: 'canvas'});
            chart.setOption({animationDuration: 350, grid: {left: 38, right: 14, top: 24, bottom: 30}, tooltip: {trigger: 'axis'}, xAxis: {type: 'category', data: Array.from({length: 12}, function (_, index) { return String(index * 2).padStart(2, '0') + ':00'; }), axisLabel: {fontSize: 10}}, yAxis: {type: 'value', axisLabel: {fontSize: 10}}, series: [{type: 'line', smooth: true, symbolSize: 6, data: values, lineStyle: {width: 3, color: '#346FB2'}, itemStyle: {color: '#346FB2'}, areaStyle: {color: 'rgba(52,111,178,.12)'}}]});
            observer = new ResizeObserver(function () { chart?.resize(); });
            observer.observe(element);
        }
        var average = values.reduce(function (sum, value) { return sum + value; }, 0) / values.length;
        drawer.querySelector('[data-trend-current]').textContent = values[values.length - 1].toFixed(1);
        drawer.querySelector('[data-trend-average]').textContent = average.toFixed(1);
        drawer.querySelector('[data-trend-maximum]').textContent = Math.max.apply(null, values).toFixed(1);
    }

    function render(drawer, trigger) {
        prepareButtons(document);
        var action = trigger.dataset.tableAction || actionFor(trigger);
        var fields = rowFields(trigger, drawer);
        var label = primaryLabel(trigger, fields, drawer);
        var isTrend = action === 'trend';
        drawer.querySelector('[data-drawer-title]').textContent = label + ' ' + (isTrend ? drawer.dataset.trendSuffix : drawer.dataset.detailSuffix);
        drawer.querySelector('[data-table-drawer-eyebrow]').textContent = isTrend ? drawer.dataset.trendEyebrow : drawer.dataset.detailEyebrow;
        drawer.querySelector('[data-table-drawer-detail]').classList.toggle('hidden', isTrend);
        drawer.querySelector('[data-table-drawer-trend]').classList.toggle('hidden', !isTrend);
        if (isTrend) renderTrend(drawer, label);
        else drawer.querySelector('[data-table-drawer-fields]').innerHTML = fields.map(function (field) { return '<div class="grid grid-cols-[110px_1fr] gap-3 py-3"><dt class="text-slate-500">' + escapeHtml(field.label) + '</dt><dd class="break-words font-semibold">' + escapeHtml(field.value) + '</dd></div>'; }).join('');
    }

    window.initializeTableActionDrawers = function () {
        prepareButtons(document);
        var drawer = document.getElementById('tableActionDrawer');
        if (!drawer || drawer.dataset.tableActionBound === 'true') return;
        drawer.dataset.tableActionBound = 'true';
        drawer.addEventListener('appdrawer:beforeopen', function (event) { render(drawer, event.detail.trigger); });
        drawer.addEventListener('appdrawer:closed', function () { if (observer) observer.disconnect(); if (chart && !chart.isDisposed()) chart.dispose(); observer = null; chart = null; });
    };
    document.addEventListener('DOMContentLoaded', window.initializeTableActionDrawers);
}());
