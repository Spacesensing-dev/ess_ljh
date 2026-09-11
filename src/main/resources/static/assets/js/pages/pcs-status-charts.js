(function () {
    function labels() { return document.getElementById('pcsPage')?.dataset || {}; }
    function createChart(elementId, option) {
        var element = document.getElementById(elementId);
        if (!element || typeof window.echarts === 'undefined') return;

        var existingChart = window.echarts.getInstanceByDom(element);
        if (existingChart) existingChart.dispose();

        var chart = window.echarts.init(element, null, {renderer: 'canvas'});
        chart.setOption(window.prepareDonutChartOption?.(element, option) || option);
        new ResizeObserver(function () {
    function labels() { return document.getElementById('pcsPage')?.dataset || {}; } chart.resize(); }).observe(element);
    }

    function drawOutputChart() {
        createChart('pcsOutputChart', {
            animationDuration: 350,
            grid: {left: 42, right: 18, top: 18, bottom: 30},
            tooltip: {trigger: 'axis'},
            xAxis: {type: 'category', boundaryGap: false, data: ['00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00', '14:00'], axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: '#94A3B8', fontSize: 10}},
            yAxis: {type: 'value', name: (labels().acOutput || 'AC 출력') + ' (kW)', min: 0, max: 800, splitNumber: 4, nameTextStyle: {color: '#346FB2', fontSize: 10}, axisLabel: {color: '#94A3B8', fontSize: 10}, splitLine: {lineStyle: {color: '#E2E8F0'}}},
            series: [{name: labels().acOutput || 'AC 출력', type: 'line', smooth: false, symbol: 'circle', symbolSize: 5, lineStyle: {color: '#3B82F6', width: 3}, itemStyle: {color: '#3B82F6'}, areaStyle: {color: 'rgba(59, 130, 246, .08)'}, data: [0, 0, 410, 300, 650, 500, 590, 465]}]
        });
    }

    function drawEfficiencyChart() {
        createChart('pcsEfficiencyChart', {
            animationDuration: 350,
            grid: {left: 40, right: 18, top: 18, bottom: 30},
            tooltip: {trigger: 'axis'},
            xAxis: {type: 'category', boundaryGap: false, data: ['00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00', '14:00'], axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: '#94A3B8', fontSize: 10}},
            yAxis: {type: 'value', min: 80, max: 100, splitNumber: 4, axisLabel: {color: '#94A3B8', fontSize: 10, formatter: '{value}%'}, splitLine: {lineStyle: {color: '#E2E8F0'}}},
            series: [{name: labels().efficiency || '효율', type: 'line', smooth: true, symbol: 'circle', symbolSize: 5, lineStyle: {color: '#22C55E', width: 3}, itemStyle: {color: '#22C55E'}, data: [93.0, 93.0, 93.5, 92.4, 93.0, 91.8, 93.4, 92.7]}]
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

    window.initializePcsStatusCharts = function () {
        drawOutputChart();
        drawEfficiencyChart();
        drawModeChart();
        drawCollectionChart();
    };

    document.addEventListener('DOMContentLoaded', window.initializePcsStatusCharts);
}());
