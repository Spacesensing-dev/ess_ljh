(function () {
    var observers = [];
    function messageData() { return document.getElementById('eventMessages')?.dataset || {}; }
    function hours(values) { var suffix = messageData().chartHourSuffix || ':00'; return values.map(function (value) { return value + suffix; }); }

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

    function drawDistributionChart() {
        createChart('pcsEventDistributionChart', {
            animationDuration: 450,
            tooltip: {trigger: 'item', formatter: function (params) { return params.name + ': ' + params.value + ' ' + messageData().chartItems + ' (' + params.percent + '%)'; }},
            series: [{type: 'pie', radius: ['58%', '80%'], label: {show: false}, itemStyle: {borderColor: '#FFFFFF', borderWidth: 3}, data: [
                {value: 3, name: 'PCS-A-01', itemStyle: {color: '#346FB2'}},
                {value: 2, name: 'PCS-A-02', itemStyle: {color: '#10B981'}},
                {value: 3, name: 'PCS-B-01', itemStyle: {color: '#F59E0B'}},
                {value: 3, name: 'PCS-C-01', itemStyle: {color: '#8B5CF6'}}
            ]}]
        });
    }

    function drawTimelineChart() {
        createChart('pcsEventTimelineChart', {
            animationDuration: 450,
            grid: {left: 26, right: 8, top: 12, bottom: 22},
            tooltip: {trigger: 'axis'},
            xAxis: {type: 'category', boundaryGap: false, data: hours(['00', '04', '08', '12', '16', '20', '24']), axisTick: {show: false}, axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: '#94A3B8', fontSize: 9}},
            yAxis: {type: 'value', max: 5, splitNumber: 3, axisLabel: {show: false}, axisTick: {show: false}, axisLine: {show: false}, splitLine: {lineStyle: {color: '#E2E8F0'}}},
            series: [
                {name: messageData().fault, type: 'line', smooth: true, showSymbol: false, lineStyle: {color: '#EF4444', width: 2}, data: [1.2, 0.8, 2.9, 1.8, 0.9, 2.1, 0.7]},
                {name: messageData().warning, type: 'line', smooth: true, showSymbol: false, lineStyle: {color: '#F59E0B', width: 2}, data: [0.9, 2.2, 2.5, 3.1, 1.5, 2.3, 0.8]},
                {name: messageData().info, type: 'line', smooth: true, showSymbol: false, lineStyle: {color: '#3B82F6', width: 2}, data: [0.6, 1.2, 0.8, 0.5, 1.7, 0.4, 1.2]}
            ]
        });
    }

    window.initializePcsEventCharts = function () {
        observers.forEach(function (observer) { observer.disconnect(); });
        observers = [];
        drawDistributionChart();
        drawTimelineChart();
    };

    document.addEventListener('DOMContentLoaded', window.initializePcsEventCharts);
}());
