(function () {
    let activePage;
    let resizeObserver;
    const charts = new Map();

    function labels() { return document.getElementById('pcsPage')?.dataset || {}; }
    function createChart(elementId, option) {
        const element = document.getElementById(elementId);
        if (!element || typeof window.echarts === 'undefined') return;
        if (!charts.has(element)) {
            charts.set(element, window.echarts.init(element, null, {renderer: 'canvas'}));
            resizeObserver.observe(element);
        }
        option.animation = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        charts.get(element).setOption(window.prepareDonutChartOption?.(element, option) || option, {notMerge: true});
    }

    function drawOutputChart(times, values) {
        createChart('pcsOutputChart', {
            animationDuration: 350,
            grid: {left: 42, right: 18, top: 18, bottom: 30},
            tooltip: {trigger: 'axis'},
            xAxis: {type: 'category', boundaryGap: false, data: times, axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: '#94A3B8', fontSize: 10}},
            yAxis: {type: 'value', name: (labels().acOutput || 'AC 출력') + ' (kW)', splitNumber: 4, nameTextStyle: {color: '#346FB2', fontSize: 10}, axisLabel: {color: '#94A3B8', fontSize: 10}, splitLine: {lineStyle: {color: '#E2E8F0'}}},
            series: [{name: labels().acOutput || 'AC 출력', type: 'line', smooth: false, symbol: 'circle', symbolSize: 5, lineStyle: {color: '#3B82F6', width: 3}, itemStyle: {color: '#3B82F6'}, areaStyle: {color: 'rgba(59, 130, 246, .08)'}, data: values}]
        });
    }

    function drawEfficiencyChart(times, values) {
        createChart('pcsEfficiencyChart', {
            animationDuration: 350,
            grid: {left: 40, right: 18, top: 18, bottom: 30},
            tooltip: {trigger: 'axis'},
            xAxis: {type: 'category', boundaryGap: false, data: times, axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: '#94A3B8', fontSize: 10}},
            yAxis: {type: 'value', min: Math.min(...values) < 80 ? 0 : 80, max: 100, splitNumber: 4, axisLabel: {color: '#94A3B8', fontSize: 10, formatter: '{value}%'}, splitLine: {lineStyle: {color: '#E2E8F0'}}},
            series: [{name: labels().efficiency || '효율', type: 'line', smooth: false, symbol: 'circle', symbolSize: 5, lineStyle: {color: '#22C55E', width: 3}, itemStyle: {color: '#22C55E'}, data: values}]
        });
    }

    function drawModeChart() {
        createChart('pcsModeChart', {
            animationDuration: 350,
            grid: {left: 56, right: 18, top: 24, bottom: 28},
            tooltip: {trigger: 'item'},
            xAxis: {type: 'value', min: 0, max: 24, axisLabel: {color: '#94A3B8', fontSize: 9, formatter: '{value}:00'}, axisLine: {lineStyle: {color: '#CBD5E1'}}, splitLine: {show: false}},
            yAxis: {type: 'category', data: ['PCS-04', 'PCS-03', 'PCS-02', 'PCS-01'], axisTick: {show: false}, axisLine: {show: false}, axisLabel: {color: '#64748B', fontSize: 11}},
            series: [{type: 'custom', renderItem: function (params, api) {
                var categoryIndex = api.value(1);
                var start = api.coord([api.value(0), categoryIndex]);
                var end = api.coord([api.value(2), categoryIndex]);
                var height = api.size([0, 1])[1] * 0.34;
                return {type: 'rect', shape: {x: start[0], y: start[1] - height / 2, width: end[0] - start[0], height: height, r: 4}, style: {fill: api.value(3)}};
            }, encode: {x: [0, 2], y: 1}, data: [[0, 0, 24, '#CBD5E1'], [0, 1, 12, '#3B82F6'], [12, 1, 24, '#22C55E'], [0, 2, 13, '#22C55E'], [13, 2, 15, '#3B82F6'], [15, 2, 24, '#CBD5E1'], [0, 3, 24, '#22C55E']]}]
        });
    }

    function drawCollectionChart() {
        createChart('pcsCollectionChart', {
            animationDuration: 350,
            series: [{type: 'pie', radius: ['58%', '76%'], center: ['30%', '50%'], label: {show: false}, itemStyle: {borderColor: '#FFFFFF', borderWidth: 3}, data: [{value: 10, name: labels().normal || '정상', itemStyle: {color: '#22C55E'}}, {value: 1, name: labels().warning || '주의', itemStyle: {color: '#F59E0B'}}, {value: 1, name: labels().failure || '고장', itemStyle: {color: '#EF4444'}}]}]
        });
    }

    // Local snapshots at 08:00, 10:00 and 12:00, before the reading shown in each row.
    const snapshots = {
        'PCS-01': {power: [650, 500, 590], efficiency: [93, 91.8, 93.4], target: 500, soc: 62.3, gridAmps: 759.4},
        'PCS-02': {power: [390, 445, 462], efficiency: [95.2, 96, 96.3], target: 480, soc: 68.7, gridAmps: 744.1},
        'PCS-03': {power: [0, -190, -290], efficiency: [0, 94.3, 95.2], target: -320, soc: 48.1, gridAmps: 495.9},
        'PCS-04': {power: [285, 302, 240], efficiency: [95.3, 95.5, 94.9]},
        'PCS-05': {power: [180, 260, 310], efficiency: [95.5, 96.1, 97.1], target: 310, soc: 64.3, gridAmps: 478.8},
        'PCS-06': {power: [0, -120, -180], efficiency: [0, 95, 96.1], target: -210, soc: 55.8, gridAmps: 325.4},
        'PCS-07': {power: [290, 350, 380], efficiency: [95.3, 95.7, 96.3], target: 400, soc: 72.2, gridAmps: 613.7},
        'PCS-08': {power: [105, 74, 0], efficiency: [95.6, 94.1, 0], target: 0, soc: 77.5, gridAmps: 0},
        'PCS-09': {power: [180, 211, 245], efficiency: [95.6, 96.2, 96.5], target: 255, soc: 58.5, gridAmps: 392.8},
        'PCS-10': {power: [-90, -125, -165], efficiency: [94.6, 95.4, 96], target: -180, soc: 54.3, gridAmps: 279.2},
        'PCS-11': {power: [215, 235, 270], efficiency: [95.7, 95.7, 96.1], target: 285, soc: 65.2, gridAmps: 437.1},
        'PCS-12': {power: [270, 355, 395], efficiency: [95.8, 96.2, 96.5], target: 410, soc: 70.9, gridAmps: 628.8}
    };

    function readDevice(row) {
        const device = {id: row.dataset.pcsId, number: Number(row.dataset.number), row};
        row.querySelectorAll('[data-pcs-field]').forEach(cell => {
            device[cell.dataset.pcsField] = cell.textContent.trim();
        });
        return device;
    }

    function showDetail(page, device) {
        const panel = page.querySelector('#pcsDetail');
        const snapshot = snapshots[device.id];
        const disconnected = device.status === '고장';
        const values = {
            ...device,
            maker: 'Sungrow', model: 'SG250HX', serial: 'SG250HXA' + (123455 + device.number),
            installed: '2024-06-10', firmware: 'V1.23.5', connection: disconnected ? '통신 끊김' : '정상 TCP',
            targetPower: disconnected ? '—' : snapshot.target.toFixed(1) + ' kW',
            reactive: disconnected ? '—' : '0.0 kVar', targetVoltage: disconnected ? '—' : '750 V',
            targetFrequency: disconnected ? '—' : '60.00 Hz', targetSoc: disconnected ? '—' : '20 ~ 90%',
            gridStatus: disconnected ? '확인 불가' : '연계 중', flowMode: device.mode + ' 모드',
            soc: disconnected ? '—' : snapshot.soc + '%',
            batteryVoltage: disconnected ? '—' : device.voltage + ' V',
            batteryCurrent: disconnected ? '—' : (-Number(device.current)).toFixed(1) + ' A',
            gridVoltage: disconnected ? '—' : '380.2 V',
            gridCurrent: disconnected ? '—' : snapshot.gridAmps.toFixed(1) + ' A',
            gridFrequency: disconnected ? '—' : device.frequency + ' Hz',
            powerLabel: device.power + ' kW'
        };
        panel.querySelectorAll('[data-reading]').forEach(field => {
            field.textContent = values[field.dataset.reading];
        });
        panel.querySelector('[data-reading-status]').replaceChildren(device.row.querySelector('[data-theme-status]').cloneNode(true));
        panel.querySelectorAll('[data-flow-arrow]').forEach(arrow => {
            arrow.classList.toggle('fa-caret-left', device.mode === '충전');
            arrow.classList.toggle('fa-caret-right', device.mode === '방전');
            arrow.classList.toggle('fa-minus', device.mode === '대기');
        });
        page.querySelectorAll('[data-pcs-chart-device]').forEach(label => label.textContent = device.id);
        page.querySelector('#pcsOutputChart').setAttribute('aria-label', device.id + ' AC 출력 추이');
        page.querySelector('#pcsEfficiencyChart').setAttribute('aria-label', device.id + ' 효율 추이');
        const times = ['08:00', '10:00', '12:00', device.time];
        drawOutputChart(times, [...snapshot.power, Number(device.power)]);
        drawEfficiencyChart(times, [...snapshot.efficiency, Number(device.efficiency)]);
    }

    function initializeSelection(page) {
        const devices = Array.from(page.querySelectorAll('tr[data-pcs-id]'), readDevice);
        const panel = page.querySelector('#pcsDetail');
        const chartCards = Array.from(page.querySelectorAll('[data-pcs-chart-device]'), label => label.closest('article'));
        const plant = page.querySelector('[name=pcsPlant]');
        const mode = page.querySelector('[name=pcsMode]');
        const status = page.querySelector('[name=pcsStatus]');
        const search = page.querySelector('[name=pcsKeyword]');
        const sort = page.querySelector('[data-pcs-sort]');
        let selected;

        function select(device, bringIntoView) {
            const changed = device !== selected;
            selected = device;
            devices.forEach(item => {
                const current = item === device;
                const button = item.row.querySelector('button');
                button.setAttribute('aria-pressed', String(current));
                button.classList.toggle('bg-brand', current);
                button.classList.toggle('text-white', current);
                item.row.classList.toggle('bg-brand/10', current);
            });
            panel.hidden = !device;
            chartCards.forEach(card => card.hidden = !device);
            if (!device) return;
            if (changed) showDetail(page, device);
            if (!bringIntoView) return;
            panel.focus({preventScroll: true});
            panel.scrollIntoView({block: 'start', behavior: 'instant'});
            if (changed && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                panel.animate([{opacity: 0.65}, {opacity: 1}], {duration: 145, easing: 'ease-out'});
            }
        }

        function filter() {
            const keyword = search.value.trim().toLowerCase();
            const scopeSummary = page.querySelector('[data-pcs-scope-summary]');
            if (scopeSummary) {
                const filters = [plant.value];
                if (mode.selectedIndex > 0) filters.push(mode.value);
                if (status.selectedIndex > 0) filters.push(status.value);
                if (keyword) filters.push(search.value.trim());
                scopeSummary.textContent = filters.join(' · ');
            }
            const visible = devices.filter(device => {
                const matches = (plant.selectedIndex === 0 || device.plant === plant.value)
                    && (mode.selectedIndex === 0 || device.mode === mode.value)
                    && (status.selectedIndex === 0 || device.status === status.value)
                    && (device.id.toLowerCase().includes(keyword) || device.name.toLowerCase().includes(keyword));
                device.row.hidden = !matches;
                return matches;
            });
            page.querySelector('[data-pcs-count]').textContent = '(' + visible.length + ')';
            page.querySelector('[data-pcs-empty]').hidden = visible.length > 0;
            select(visible.includes(selected) ? selected : visible[0], false);
        }

        devices.forEach(device => device.row.addEventListener('click', () => select(device, true)));
        panel.querySelector('[data-pcs-return]').addEventListener('click', () => selected.row.querySelector('button').focus());
        page.querySelector('[data-pcs-reset]').addEventListener('click', () => {
            plant.selectedIndex = mode.selectedIndex = status.selectedIndex = 0;
            search.value = '';
            filter();
        });
        [plant, mode, status].forEach(control => control.addEventListener('change', filter));
        search.addEventListener('input', filter);
        sort.addEventListener('click', () => {
            const severityFirst = sort.getAttribute('aria-pressed') !== 'true';
            sort.setAttribute('aria-pressed', String(severityFirst));
            const ranks = {'고장': 0, '주의': 1, '정상': 2};
            devices.sort((a, b) => (severityFirst ? ranks[a.status] - ranks[b.status] : 0) || a.number - b.number);
            devices.forEach(device => device.row.parentElement.append(device.row));
        });
        filter();
    }

    window.initializePcsStatusCharts = function () {
        const page = document.getElementById('pcsPage');
        if (page === activePage) return;
        resizeObserver?.disconnect();
        charts.forEach(chart => chart.dispose());
        charts.clear();
        activePage = page;
        if (!page) return;
        resizeObserver = new ResizeObserver(entries => {
            entries.forEach(entry => {
                if (entry.contentRect.width > 0) charts.get(entry.target)?.resize();
            });
        });
        initializeSelection(page);
        drawModeChart();
        drawCollectionChart();
    };

    document.addEventListener('DOMContentLoaded', window.initializePcsStatusCharts);
}());
