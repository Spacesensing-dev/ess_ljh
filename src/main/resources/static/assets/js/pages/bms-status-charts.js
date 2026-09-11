(function () {
    var managedElements = [];

    function disposeManagedCharts() {
        managedElements.forEach(function (element) {
            if (element._bmsResizeObserver) {
                element._bmsResizeObserver.disconnect();
                element._bmsResizeObserver = null;
            }
            if (window.echarts) {
                var chart = window.echarts.getInstanceByDom(element);
                if (chart) chart.dispose();
            }
        });
        managedElements = [];
    }

    function createChart(root, elementId, option) {
        var element = root.querySelector('#' + elementId);
        if (!element || element.offsetParent === null || typeof window.echarts === 'undefined') return;
        if (element._bmsResizeObserver) element._bmsResizeObserver.disconnect();
        var existingChart = window.echarts.getInstanceByDom(element);
        if (existingChart) existingChart.dispose();
        var chart = window.echarts.init(element, null, {renderer: 'canvas'});
        chart.setOption(window.prepareDonutChartOption?.(element, option) || option);
        element._bmsResizeObserver = new ResizeObserver(function () {
            if (document.documentElement.contains(element)) chart.resize();
        });
        element._bmsResizeObserver.observe(element);
        managedElements.push(element);
    }

    function pad(value) { return String(value).padStart(2, '0'); }

    function translations(root) {
        var data = root.dataset;
        return {
            normal: data.normal || '정상', warning: data.warning || '경고', alarm: data.alarm || '알람',
            good: data.good || '양호', cellVoltage: data.cellVoltage || '셀 전압',
            cellTemperature: data.cellTemperature || '셀 온도', balancingCells: data.balancingCells || '밸런싱 셀',
            otherCells: data.otherCells || '일반 셀', hours: (data.hours || '00시|04시|08시|12시|16시|20시|현재').split('|'),
            packCurrent: data.packCurrent || '팩 전류', averageCellTemperature: data.averageCellTemperature || '셀 평균 온도'
        };
    }

    function moduleData(rack, module) {
        var seed = rack * 17 + module * 11;
        var status = rack === 6 && module === 2 ? 'alarm' : ((rack === 2 || rack === 4) && module === 2 ? 'warning' : 'normal');
        var averageVoltage = 3.286 + (seed % 25) / 1000;
        var voltageSpread = 38 + (seed % 31) + (status === 'alarm' ? 58 : 0);
        var averageTemperature = 24.8 + (seed % 36) / 10;
        var temperatureSpread = 2.1 + (seed % 20) / 10 + (status === 'alarm' ? 3.0 : 0);
        return {
            rack: rack, module: module, seed: seed, status: status,
            packVoltage: 704 + rack * 3.1 + module * 1.7,
            packCurrent: -8.5 - (seed % 18) * 0.9,
            soc: 68 + (seed % 25) * 0.7,
            soh: 91 + (seed % 16) * 0.4,
            averageVoltage: averageVoltage,
            voltageSpread: voltageSpread,
            averageTemperature: averageTemperature,
            temperatureSpread: temperatureSpread,
            balance: 14 + (seed % 53),
            insulation: 2.1 + (seed % 9) / 10
        };
    }

    function heatmapData(data, type) {
        var values = [];
        for (var row = 0; row < 8; row += 1) {
            for (var column = 0; column < 16; column += 1) {
                var offset = ((row * 7 + column * 11 + data.seed) % 21) - 10;
                var value = type === 'voltage'
                    ? data.averageVoltage + offset * data.voltageSpread / 20000
                    : data.averageTemperature + offset * data.temperatureSpread / 20;
                values.push([column, row, Number(value.toFixed(type === 'voltage' ? 3 : 1))]);
            }
        }
        return values;
    }

    function heatmapOption(data, type, text) {
        var columns = Array.from({length: 16}, function (_, index) { return pad(index + 1); });
        var rows = Array.from({length: 8}, function (_, index) { return pad(index + 1); });
        var voltage = type === 'voltage';
        var unit = voltage ? ' V' : '°C';
        var minimum = voltage ? data.averageVoltage - data.voltageSpread / 2000 : data.averageTemperature - data.temperatureSpread / 2;
        var maximum = voltage ? data.averageVoltage + data.voltageSpread / 2000 : data.averageTemperature + data.temperatureSpread / 2;
        return {
            animationDuration: 250,
            tooltip: {position: 'top', formatter: function (params) { return 'Cell ' + rows[params.value[1]] + '-' + columns[params.value[0]] + '<br><strong>' + params.value[2] + unit + '</strong>'; }},
            grid: {top: 32, right: 12, bottom: 54, left: 32},
            xAxis: {type: 'category', data: columns, position: 'top', splitArea: {show: true}, axisTick: {show: false}, axisLine: {show: false}, axisLabel: {color: '#64748B', fontSize: 9}},
            yAxis: {type: 'category', data: rows, inverse: true, splitArea: {show: true}, axisTick: {show: false}, axisLine: {show: false}, axisLabel: {color: '#64748B', fontSize: 9}},
            visualMap: {min: minimum, max: maximum, calculable: false, orient: 'horizontal', left: 'center', bottom: 4, itemWidth: 10, itemHeight: 230, text: [maximum.toFixed(voltage ? 3 : 1) + unit, minimum.toFixed(voltage ? 3 : 1) + unit], textStyle: {color: '#64748B', fontSize: 9}, inRange: {color: voltage ? ['#2563EB', '#38BDF8', '#6EE7B7', '#FDE047', '#FB923C'] : ['#38BDF8', '#6EE7B7', '#FDE047', '#FB923C', '#EF4444']}},
            series: [{name: voltage ? text.cellVoltage : text.cellTemperature, type: 'heatmap', data: heatmapData(data, type), label: {show: true, fontSize: 8, color: '#334155', formatter: function (params) { return params.value[2]; }}, itemStyle: {borderColor: '#FFFFFF', borderWidth: 2, borderRadius: 3}}]
        };
    }

    function balanceOption(value, text) {
        return {animationDuration: 250, series: [{type: 'pie', radius: ['70%', '88%'], center: ['50%', '50%'], silent: true, label: {show: false}, data: [{value: value, name: text.balancingCells, itemStyle: {color: '#10B981'}}, {value: 100 - value, name: text.otherCells, itemStyle: {color: '#E2E8F0'}}]}]};
    }

    function trendOption(name, unit, color, values, minimum, maximum, hours) {
        return {
            animationDuration: 250,
            tooltip: {trigger: 'axis', valueFormatter: function (value) { return value.toFixed(1) + ' ' + unit; }},
            grid: {top: 18, right: 12, bottom: 24, left: 38},
            xAxis: {type: 'category', boundaryGap: false, data: hours, axisTick: {show: false}, axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: '#94A3B8', fontSize: 9, interval: 1}},
            yAxis: {type: 'value', min: minimum, max: maximum, splitNumber: 3, axisLabel: {color: '#94A3B8', fontSize: 9}, splitLine: {lineStyle: {color: '#E2E8F0', type: 'dashed'}}},
            series: [{name: name, type: 'line', data: values, smooth: true, showSymbol: false, lineStyle: {width: 2.5, color: color}, itemStyle: {color: color}, areaStyle: {color: color, opacity: 0.08}}]
        };
    }

    function setField(root, name, value) {
        root.querySelectorAll('[data-bms-field="' + name + '"]').forEach(function (element) { element.textContent = value; });
    }

    function render(root) {
        var state = root._bmsDemoState;
        var data = moduleData(state.rack, state.module);
        var text = translations(root);
        var statusLabel = text[data.status];
        var label = 'Rack ' + pad(data.rack) + ' · Module ' + pad(data.module);
        var statusColor = data.status === 'alarm' ? 'text-rose-600' : (data.status === 'warning' ? 'text-amber-600' : 'text-emerald-600');
        root.querySelectorAll('[data-bms-selection-label]').forEach(function (element) { element.textContent = label; });
        root.querySelectorAll('[data-bms-selection-path]').forEach(function (element) { element.textContent = label.replace(' · ', ' > '); });
        Array.from(root.querySelectorAll('table')).forEach(function (table) {
            var caption = table.querySelector('caption');
            if (!caption || caption.textContent.trim() !== root.dataset.cellTable) return;
            table.querySelectorAll('tbody tr').forEach(function (row) {
                if (row.cells.length > 1) {
                    row.cells[0].textContent = 'Rack ' + pad(data.rack);
                    row.cells[1].textContent = 'Module ' + pad(data.module);
                }
            });
        });
        root.querySelectorAll('[data-bms-module]').forEach(function (button) {
            var selected = Number(button.dataset.rack) === data.rack && Number(button.dataset.module) === data.module;
            button.setAttribute('aria-pressed', String(selected));
            button.classList.toggle('ring-2', selected);
            button.classList.toggle('ring-brand', selected);
            button.classList.toggle('ring-offset-2', selected);
        });
        root.querySelectorAll('[data-bms-panel]').forEach(function (panel) { panel.classList.toggle('hidden', panel.dataset.bmsPanel !== state.tab); });
        root.querySelectorAll('[data-bms-tab]').forEach(function (tab) {
            var selected = tab.dataset.bmsTab === state.tab;
            tab.setAttribute('aria-selected', String(selected));
            tab.tabIndex = selected ? 0 : -1;
            tab.classList.toggle('border-brand', selected);
            tab.classList.toggle('text-brand', selected);
            tab.classList.toggle('font-bold', selected);
            tab.classList.toggle('border-transparent', !selected);
            tab.classList.toggle('text-slate-500', !selected);
            tab.classList.toggle('font-semibold', !selected);
        });
        setField(root, 'packVoltage', data.packVoltage.toFixed(1) + ' V');
        setField(root, 'packCurrent', data.packCurrent.toFixed(1) + ' A');
        setField(root, 'soc', data.soc.toFixed(1) + '%');
        setField(root, 'soh', data.soh.toFixed(1) + '%');
        setField(root, 'status', statusLabel);
        setField(root, 'balance', data.balance + '%');
        setField(root, 'averageVoltage', data.averageVoltage.toFixed(3) + ' V');
        setField(root, 'averageTemperature', data.averageTemperature.toFixed(1) + '°C');
        setField(root, 'voltageSpread', data.voltageSpread + ' mV');
        setField(root, 'temperatureSpread', data.temperatureSpread.toFixed(1) + '°C');
        setField(root, 'maximum', (data.averageVoltage + data.voltageSpread / 2000).toFixed(3) + ' V / ' + (data.averageTemperature + data.temperatureSpread / 2).toFixed(1) + '°C');
        setField(root, 'minimum', (data.averageVoltage - data.voltageSpread / 2000).toFixed(3) + ' V / ' + (data.averageTemperature - data.temperatureSpread / 2).toFixed(1) + '°C');
        setField(root, 'spread', data.voltageSpread + ' mV / ' + data.temperatureSpread.toFixed(1) + '°C');
        setField(root, 'average', data.averageVoltage.toFixed(3) + ' V / ' + data.averageTemperature.toFixed(1) + '°C');
        setField(root, 'insulation', text.good + ' · ' + data.insulation.toFixed(1) + ' MΩ');
        setField(root, 'statusSummary', statusLabel);
        [root.querySelector('[data-bms-field="status"]'), root.querySelector('[data-bms-field="statusSummary"]')].forEach(function (element) {
            if (!element) return;
            element.classList.remove('text-rose-600', 'text-amber-600', 'text-emerald-600');
            element.classList.add(statusColor);
        });
        disposeManagedCharts();
        createChart(root, 'bmsBalanceChart', balanceOption(data.balance, text));
        if (state.tab === 'voltage') createChart(root, 'bmsCellVoltageChart', heatmapOption(data, 'voltage', text));
        if (state.tab === 'temperature') createChart(root, 'bmsCellTemperatureChart', heatmapOption(data, 'temperature', text));
        var variation = (data.seed % 7) / 10;
        createChart(root, 'bmsSocTrendChart', trendOption('SOC', '%', '#346FB2', [data.soc - 5.1, data.soc - 4, data.soc - 2.8, data.soc - 1.4, data.soc - 0.8, data.soc - 0.3, data.soc], Math.floor(data.soc - 10), Math.ceil(data.soc + 5), text.hours));
        createChart(root, 'bmsCurrentTrendChart', trendOption(text.packCurrent, 'A', '#8B5CF6', [data.packCurrent + 6, data.packCurrent + 2, data.packCurrent - 1, data.packCurrent - 4, data.packCurrent - 2, data.packCurrent + variation, data.packCurrent], Math.floor(data.packCurrent - 10), Math.ceil(data.packCurrent + 10), text.hours));
        createChart(root, 'bmsTemperatureTrendChart', trendOption(text.averageCellTemperature, '°C', '#F59E0B', [data.averageTemperature - 1.8, data.averageTemperature - 1.3, data.averageTemperature - 0.8, data.averageTemperature + 0.2, data.averageTemperature + 0.7, data.averageTemperature + 0.3, data.averageTemperature], Math.floor(data.averageTemperature - 5), Math.ceil(data.averageTemperature + 5), text.hours));
    }

    function activateTab(root, tab, focus) {
        root._bmsDemoState.tab = tab.dataset.bmsTab;
        render(root);
        if (focus) tab.focus();
    }

    function bind(root) {
        if (root.dataset.bmsInteractionsBound === 'true') return;
        root.dataset.bmsInteractionsBound = 'true';
        root.addEventListener('click', function (event) {
            var tab = event.target.closest('[data-bms-tab]');
            if (tab && root.contains(tab)) activateTab(root, tab, false);
            var moduleButton = event.target.closest('[data-bms-module]');
            if (moduleButton && root.contains(moduleButton)) {
                root._bmsDemoState.rack = Number(moduleButton.dataset.rack);
                root._bmsDemoState.module = Number(moduleButton.dataset.module);
                render(root);
            }
        });
        root.addEventListener('keydown', function (event) {
            var tab = event.target.closest('[data-bms-tab]');
            if (!tab) return;
            var tabs = Array.from(root.querySelectorAll('[data-bms-tab]'));
            var index = tabs.indexOf(tab);
            var nextIndex = index;
            if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (index + 1) % tabs.length;
            else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (index - 1 + tabs.length) % tabs.length;
            else if (event.key === 'Home') nextIndex = 0;
            else if (event.key === 'End') nextIndex = tabs.length - 1;
            else return;
            event.preventDefault();
            activateTab(root, tabs[nextIndex], true);
        });
    }

    window.initializeBmsStatusCharts = function () {
        var root = document.getElementById('bmsPage');
        if (!root) { disposeManagedCharts(); return; }
        if (!root._bmsDemoState) root._bmsDemoState = {rack: 3, module: 3, tab: 'overview'};
        bind(root);
        render(root);
    };
    document.addEventListener('DOMContentLoaded', window.initializeBmsStatusCharts);
}());
