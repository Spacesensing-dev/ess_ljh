(function () {
    var managedElements = [];
    var meters = {
        'MTR-01': {id: 'MTR-01', locationKey: 'receivingPanel', voltage: [381.2, 380.7, 382.1], current: [152.8, 149.6, 151.9], power: [421.3, 414.8, 420.3], reactive: [43.6, 41.9, 43.2], apparent: [423.6, 416.9, 422.5], factor: [0.99, 0.99, 0.99], manufacturer: 'LS ELECTRIC', model: 'EM720', ratedVoltage: '3P4W, 380V/220V', ratedCurrent: '600A', ctRatio: '600/5A', installedAt: '2023-06-15', lastReceived: '2025-05-20 14:32:30', signal: '-62 dBm', ip: '192.168.1.101', deviceTime: '14:32:29', scale: 1.00},
        'MTR-02': {id: 'MTR-02', locationKey: 'pcsBuilding', voltage: [380.5, 380.1, 380.9], current: [98.1, 97.3, 98.6], power: [272.8, 268.7, 270.8], reactive: [-12.1, -11.6, -11.9], apparent: [273.1, 268.9, 271.1], factor: [1.00, 1.00, 1.00], manufacturer: 'LS ELECTRIC', model: 'EM720', ratedVoltage: '3P4W, 380V/220V', ratedCurrent: '400A', ctRatio: '400/5A', installedAt: '2023-06-16', lastReceived: '2025-05-20 14:32:29', signal: '-65 dBm', ip: '192.168.1.102', deviceTime: '14:32:28', scale: 0.65},
        'MTR-03': {id: 'MTR-03', locationKey: 'combinerBox1', voltage: [381.0, 381.5, 381.3], current: [45.2, 44.7, 45.4], power: [192.8, 190.1, 192.7], reactive: [6.4, 6.1, 6.4], apparent: [192.9, 190.2, 192.8], factor: [1.00, 1.00, 1.00], manufacturer: 'Schneider Electric', model: 'PM5560', ratedVoltage: '3P4W, 380V/220V', ratedCurrent: '200A', ctRatio: '200/5A', installedAt: '2023-08-02', lastReceived: '2025-05-20 14:32:28', signal: '-59 dBm', ip: '192.168.1.103', deviceTime: '14:32:27', scale: 0.46},
        'MTR-04': {id: 'MTR-04', locationKey: 'combinerBox2', voltage: [380.8, 380.6, 380.7], current: [35.3, 34.9, 35.1], power: [128.5, 126.4, 127.2], reactive: [3.3, 3.2, 3.2], apparent: [128.6, 126.4, 127.3], factor: [1.00, 1.00, 1.00], manufacturer: 'Schneider Electric', model: 'PM5560', ratedVoltage: '3P4W, 380V/220V', ratedCurrent: '150A', ctRatio: '150/5A', installedAt: '2023-08-03', lastReceived: '2025-05-20 14:32:27', signal: '-67 dBm', ip: '192.168.1.104', deviceTime: '14:32:26', scale: 0.31}
    };
    var periods = {
        hour: {labelKey: 'periodHour', labels: ['13:35', '13:40', '13:45', '13:50', '13:55', '14:00', '14:05', '14:10', '14:15', '14:20', '14:25', '14:30'], values: [1040, 1090, 1130, 1080, 1170, 1210, 1190, 1240, 1280, 1260, 1300, 1256]},
        day: {labelKey: 'periodDay', labels: ['00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'], values: [780, 720, 690, 760, 930, 1110, 1260, 1256, 1190, 1080, 970, 850]},
        week: {labelKey: 'periodWeek', labels: null, values: [1080, 1160, 1210, 1130, 1260, 920, 870]},
        month: {labelKey: 'periodMonth', labels: ['01', '04', '07', '10', '13', '16', '19', '22', '25', '28', '30'], values: [980, 1060, 1120, 1040, 1190, 1250, 1170, 1280, 1210, 1150, 1256]}
    };

    function labels(root) {
        return Object.assign({}, root.dataset, {weekdays: (root.dataset.weekdays || 'Mon,Tue,Wed,Thu,Fri,Sat,Sun').split(',')});
    }

    function disposeManagedCharts() {
        managedElements.forEach(function (element) {
            if (element._powerMeterResizeObserver) {
                element._powerMeterResizeObserver.disconnect();
                element._powerMeterResizeObserver = null;
            }
            if (window.echarts) {
                var chart = window.echarts.getInstanceByDom(element);
                if (chart) chart.dispose();
            }
        });
        managedElements = [];
    }

    function createChart(root, id, option) {
        var element = root.querySelector('#' + id);
        if (!element || element.offsetParent === null || typeof window.echarts === 'undefined') return;
        if (element._powerMeterResizeObserver) element._powerMeterResizeObserver.disconnect();
        var existing = window.echarts.getInstanceByDom(element);
        if (existing) existing.dispose();
        var chart = window.echarts.init(element, null, {renderer: 'canvas'});
        chart.setOption(window.prepareDonutChartOption?.(element, option) || option);
        element._powerMeterResizeObserver = new ResizeObserver(function () {
            if (document.documentElement.contains(element)) chart.resize();
        });
        element._powerMeterResizeObserver.observe(element);
        managedElements.push(element);
    }

    function axisStyle() {
        return {axisTick: {show: false}, axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: '#94A3B8', fontSize: 9}};
    }

    function average(values) {
        return values.reduce(function (sum, value) { return sum + value; }, 0) / values.length;
    }

    function format(root, value, digits) {
        return value.toLocaleString(root.dataset.locale || 'en', {minimumFractionDigits: digits, maximumFractionDigits: digits});
    }

    function setField(root, name, value) {
        root.querySelectorAll('[data-meter-field="' + name + '"]').forEach(function (element) { element.textContent = value; });
    }

    function phaseOption(root, meter) {
        var text = labels(root);
        return {
            animationDuration: 250, color: ['#3B82F6', '#10B981', '#F97316'],
            tooltip: {trigger: 'axis', axisPointer: {type: 'shadow'}},
            legend: {top: 0, right: 0, itemWidth: 8, itemHeight: 8, textStyle: {color: '#64748B', fontSize: 9}},
            grid: {top: 34, right: 10, bottom: 24, left: 40},
            xAxis: Object.assign({type: 'category', data: [text.activePower, text.reactivePower, text.apparentPower]}, axisStyle()),
            yAxis: Object.assign({type: 'value', name: 'kW / kVar / kVA', nameTextStyle: {color: '#94A3B8', fontSize: 9}, splitLine: {lineStyle: {color: '#E2E8F0', type: 'dashed'}}}, axisStyle()),
            series: [text.phaseA, text.phaseB, text.phaseC].map(function (name, index) { return {name: name, type: 'bar', barMaxWidth: 18, data: [meter.power[index], meter.reactive[index], meter.apparent[index]], itemStyle: {borderRadius: [3, 3, 0, 0]}}; })
        };
    }

    function loadOption(root, meter, period) {
        var text = labels(root);
        var data = periods[period];
        var values = data.values.map(function (value) { return Number((value * meter.scale).toFixed(1)); });
        var axisLabels = period === 'week' ? text.weekdays : data.labels;
        return {
            animationDuration: 250,
            tooltip: {trigger: 'axis', valueFormatter: function (value) { return value.toLocaleString() + ' kW'; }},
            grid: {top: 20, right: 12, bottom: 25, left: 48},
            xAxis: Object.assign({type: 'category', boundaryGap: false, data: axisLabels}, axisStyle()),
            yAxis: Object.assign({type: 'value', min: 0, max: Math.ceil(Math.max.apply(null, values) / 200) * 200 + 200, splitNumber: 4, splitLine: {lineStyle: {color: '#E2E8F0', type: 'dashed'}}}, axisStyle()),
            series: [{name: text.activePower, type: 'line', smooth: 0.35, showSymbol: false, data: values, lineStyle: {width: 2.5, color: '#346FB2'}, itemStyle: {color: '#346FB2'}, areaStyle: {color: '#346FB2', opacity: 0.1}, markPoint: {symbolSize: 42, data: [{type: 'max', name: text.maximumDemand}], label: {fontSize: 8, formatter: '{c}'}}}]
        };
    }

    function usageOption(root, meter) {
        var text = labels(root);
        var base = [270, 230, 145, 250, 288, 320, 365, 410, 530, 455, 498, 302, 350, 430];
        return {
            animationDuration: 250,
            tooltip: {trigger: 'axis', axisPointer: {type: 'shadow'}, valueFormatter: function (value) { return value + ' MWh'; }},
            grid: {top: 18, right: 10, bottom: 25, left: 38},
            xAxis: Object.assign({type: 'category', data: ['04/21', '04/23', '04/25', '04/27', '04/29', '05/01', '05/03', '05/05', '05/07', '05/09', '05/11', '05/13', '05/15', '05/17'], axisLabel: {color: '#94A3B8', fontSize: 8, interval: 1}}, axisStyle()),
            yAxis: Object.assign({type: 'value', min: 0, max: Math.ceil(600 * meter.scale / 100) * 100, splitNumber: 3, splitLine: {lineStyle: {color: '#E2E8F0', type: 'dashed'}}}, axisStyle()),
            series: [{name: text.dailyUsage, type: 'bar', barMaxWidth: 14, data: base.map(function (value) { return Math.round(value * meter.scale); }), itemStyle: {color: '#3B82F6', borderRadius: [3, 3, 0, 0]}}]
        };
    }

    function communicationOption(root) {
        var text = labels(root);
        return {animationDuration: 250, tooltip: {trigger: 'item', formatter: function (params) { return params.name + '<br><strong>' + params.value + ' ' + (params.value === 1 ? text.unit : text.units) + ' (' + params.percent + '%)</strong>'; }}, series: [{type: 'pie', radius: ['62%', '80%'], center: ['32%', '50%'], label: {show: false}, itemStyle: {borderColor: '#FFFFFF', borderWidth: 2}, data: [{value: 11, name: text.normal, itemStyle: {color: '#22C55E'}}, {value: 1, name: text.alarm, itemStyle: {color: '#EF4444'}}, {value: 0, name: text.disconnected, itemStyle: {color: '#94A3B8'}}]}]};
    }

    function renderSummary(root, meter) {
        var body = root.querySelector('#powerMeterPhaseSummaryBody');
        if (!body) return;
        var text = labels(root);
        var rows = [
            [text.voltage, meter.voltage, 1], [text.current, meter.current, 1], [text.activePower, meter.power, 1], [text.powerFactor, meter.factor, 2]
        ];
        body.innerHTML = rows.map(function (row) {
            return '<tr><th class="px-2 py-2.5 text-left font-medium text-slate-500">' + row[0] + '</th>' + row[1].map(function (value) { return '<td>' + format(root, value, row[2]) + '</td>'; }).join('') + '<td class="font-bold">' + format(root, average(row[1]), row[2]) + '</td></tr>';
        }).join('');
    }

    function render(root) {
        var state = root._powerMeterDemoState;
        var meter = meters[state.meterId];
        var text = labels(root);
        root.querySelectorAll('[data-power-meter-row]').forEach(function (row) {
            var selected = row.dataset.meterId === meter.id;
            row.tabIndex = 0;
            row.setAttribute('aria-selected', String(selected));
            row.classList.toggle('bg-brand/[0.045]', selected);
            var radio = row.querySelector('input[type="radio"]');
            if (radio) radio.checked = selected;
            var idCell = row.querySelector('[data-meter-id-cell]');
            if (idCell) {
                idCell.classList.toggle('font-bold', selected);
                idCell.classList.toggle('text-brand', selected);
                idCell.classList.toggle('font-semibold', !selected);
            }
        });
        root.querySelectorAll('[data-period]').forEach(function (button) {
            var selected = button.dataset.period === state.period;
            button.setAttribute('aria-pressed', String(selected));
            button.classList.toggle('bg-white', selected);
            button.classList.toggle('text-brand', selected);
            button.classList.toggle('shadow-sm', selected);
            button.classList.toggle('text-slate-500', !selected);
        });
        setField(root, 'id', meter.id);
        setField(root, 'location', '(' + text[meter.locationKey] + ')');
        ['manufacturer', 'model', 'ratedVoltage', 'ratedCurrent', 'ctRatio', 'installedAt', 'lastReceived', 'signal', 'ip', 'deviceTime'].forEach(function (field) { setField(root, field, meter[field]); });
        setField(root, 'interval', text.oneSecond);
        setField(root, 'communication', text.normal);
        renderSummary(root, meter);
        var loadChart = root.querySelector('#powerMeterLoadChart');
        if (loadChart) loadChart.setAttribute('aria-label', text.loadAria.replace('{id}', meter.id).replace('{period}', text[periods[state.period].labelKey]));
        disposeManagedCharts();
        createChart(root, 'powerMeterPhaseChart', phaseOption(root, meter));
        createChart(root, 'powerMeterLoadChart', loadOption(root, meter, state.period));
        createChart(root, 'powerMeterUsageChart', usageOption(root, meter));
        createChart(root, 'powerMeterCommunicationChart', communicationOption(root));
    }

    function selectMeter(root, meterId) {
        if (!meters[meterId]) return;
        root._powerMeterDemoState.meterId = meterId;
        render(root);
    }

    function bind(root) {
        if (root.dataset.powerMeterInteractionsBound === 'true') return;
        root.dataset.powerMeterInteractionsBound = 'true';
        root.addEventListener('change', function (event) {
            if (event.target.matches('input[name="powerMeterSelection"]')) selectMeter(root, event.target.value);
        });
        root.addEventListener('click', function (event) {
            var periodButton = event.target.closest('[data-period]');
            if (periodButton && root.contains(periodButton)) {
                root._powerMeterDemoState.period = periodButton.dataset.period;
                render(root);
                return;
            }
            var row = event.target.closest('[data-power-meter-row]');
            if (row && root.contains(row) && !event.target.matches('input[type="radio"]')) selectMeter(root, row.dataset.meterId);
        });
        root.addEventListener('keydown', function (event) {
            if (event.target.matches('input[name="powerMeterSelection"]')) {
                var radios = Array.from(root.querySelectorAll('input[name="powerMeterSelection"]'));
                var currentIndex = radios.indexOf(event.target);
                var nextIndex = currentIndex;
                if (event.key === 'ArrowDown' || event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % radios.length;
                else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + radios.length) % radios.length;
                else if (event.key === 'Home') nextIndex = 0;
                else if (event.key === 'End') nextIndex = radios.length - 1;
                else if (event.key !== ' ' && event.key !== 'Enter') return;
                event.preventDefault();
                radios[nextIndex].focus();
                selectMeter(root, radios[nextIndex].value);
                return;
            }
            var row = event.target.closest('[data-power-meter-row]');
            if (!row || (event.key !== 'Enter' && event.key !== ' ')) return;
            event.preventDefault();
            selectMeter(root, row.dataset.meterId);
        });
    }

    window.initializePowerMeterCharts = function () {
        var root = document.getElementById('powerMeterPage');
        if (!root) { disposeManagedCharts(); return; }
        if (!root._powerMeterDemoState) root._powerMeterDemoState = {meterId: 'MTR-01', period: 'hour'};
        bind(root);
        render(root);
    };
    document.addEventListener('DOMContentLoaded', window.initializePowerMeterCharts);
}());
