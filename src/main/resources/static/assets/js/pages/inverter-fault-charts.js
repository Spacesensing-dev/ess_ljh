(function () {
    var observers = [];

    function createChart(elementId, option) {
        var element = document.getElementById(elementId);
        if (!element || typeof window.echarts === 'undefined') return;

        var existingChart = window.echarts.getInstanceByDom(element);
        if (existingChart) existingChart.dispose();

        var chart = window.echarts.init(element, null, {renderer: 'canvas'});
        chart.setOption(window.prepareDonutChartOption?.(element, option) || option);
        var observer = new ResizeObserver(function () { chart.resize(); });
        observer.observe(element);
        observers.push(observer);
    }

    function drawFaultOutputChart() {
        createChart('inverterFaultOutputChart', {
            animationDuration: 450,
            grid: {left: 42, right: 12, top: 18, bottom: 28},
            tooltip: {trigger: 'axis', valueFormatter: function (value) { return value + ' kW'; }},
            xAxis: {type: 'category', boundaryGap: false, data: ['11:00', '13:00', '15:00', '17:00', '19:00', '21:00', '23:00', '01:00', '03:00', '05:00', '07:00', '09:00', '11:00'], axisTick: {show: false}, axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: '#94A3B8', fontSize: 9, interval: 2}},
            yAxis: {type: 'value', min: 0, max: 600, splitNumber: 3, axisLabel: {color: '#94A3B8', fontSize: 9}, splitLine: {lineStyle: {color: '#E2E8F0'}}},
            series: [{name: '출력', type: 'line', step: 'end', showSymbol: false, lineStyle: {color: '#3B82F6', width: 2.5}, areaStyle: {color: 'rgba(59, 130, 246, 0.12)'}, data: [420, 390, 445, 405, 432, 458, 421, 310, 0, 0, 0, 0, 0]}]
        });
    }

    function drawFaultTypeChart() {
        createChart('inverterFaultTypeChart', {
            animationDuration: 450,
            tooltip: {trigger: 'item', formatter: '{b}: {c}건 ({d}%)'},
            series: [{
                type: 'pie',
                radius: ['56%', '78%'],
                center: ['50%', '43%'],
                label: {show: false},
                itemStyle: {borderColor: '#FFFFFF', borderWidth: 3},
                data: [
                    {value: 2, name: '출력 불능', itemStyle: {color: '#EF4444'}},
                    {value: 2, name: '통신 두절', itemStyle: {color: '#F97316'}},
                    {value: 1, name: '과열 경고', itemStyle: {color: '#FBBF24'}},
                    {value: 1, name: '절연 이상', itemStyle: {color: '#64748B'}},
                    {value: 1, name: '기타', itemStyle: {color: '#CBD5E1'}}
                ]
            }]
        });
    }

    window.initializeInverterFaultCharts = function () {
        observers.forEach(function (observer) { observer.disconnect(); });
        observers = [];
        drawFaultOutputChart();
        drawFaultTypeChart();
    };

    document.addEventListener('DOMContentLoaded', window.initializeInverterFaultCharts);
}());
