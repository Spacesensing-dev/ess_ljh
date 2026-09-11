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

    function drawTimelineChart() {
        var palette = window.getThemePalette?.() || {};
        createChart('eventTimelineChart', {
            animationDuration: 450,
            backgroundColor: 'transparent',
            textStyle: {color: palette.textMuted || '#94A3B8'},
            grid: {left: 30, right: 8, top: 12, bottom: 22},
            tooltip: {trigger: 'axis', backgroundColor: palette.surfaceElevated || '#FFFFFF', borderColor: palette.outline || '#E2E8F0', textStyle: {color: palette.text || '#0F172A'}},
            xAxis: {type: 'category', boundaryGap: false, data: hours(['00', '04', '08', '12', '16', '20', '24']), axisTick: {show: false}, axisLine: {lineStyle: {color: palette.outline || '#CBD5E1'}}, axisLabel: {color: palette.textMuted || '#94A3B8', fontSize: 9}},
            yAxis: {type: 'value', min: 0, max: 6, splitNumber: 3, axisLabel: {show: false}, axisLine: {show: false}, axisTick: {show: false}, splitLine: {lineStyle: {color: palette.divider || '#E2E8F0'}}},
            series: [
                {name: messageData().fault, type: 'line', smooth: true, showSymbol: false, lineStyle: {color: '#EF4444', width: 2}, data: [2, 2.4, 2.1, 4.8, 3.1, 3.6, 2.5]},
                {name: messageData().warning, type: 'line', smooth: true, showSymbol: false, lineStyle: {color: '#F59E0B', width: 2}, data: [1.4, 1.7, 2.2, 5.3, 3.4, 1.9, 2.1]},
                {name: messageData().info, type: 'line', smooth: true, showSymbol: false, lineStyle: {color: '#3B82F6', width: 2}, data: [0.5, 0.7, 1.1, 2, 1.4, 0.9, 1.1]}
            ]
        });
    }

    function drawPlantDistributionChart() {
        var palette = window.getThemePalette?.() || {};
        createChart('eventPlantDistributionChart', {
            animationDuration: 450,
            backgroundColor: 'transparent',
            tooltip: {trigger: 'item', formatter: function (params) { return params.name + ': ' + params.value + ' ' + messageData().chartItems + ' (' + params.percent + '%)'; }, backgroundColor: palette.surfaceElevated || '#FFFFFF', borderColor: palette.outline || '#E2E8F0', textStyle: {color: palette.text || '#0F172A'}},
            series: [{type: 'pie', radius: ['58%', '80%'], label: {show: false}, itemStyle: {borderColor: palette.surface || '#FFFFFF', borderWidth: 3}, data: [
                {value: 12, name: 'Plant A', itemStyle: {color: '#346FB2'}},
                {value: 6, name: 'Plant B', itemStyle: {color: '#10B981'}},
                {value: 4, name: 'Plant C', itemStyle: {color: '#F59E0B'}},
                {value: 2, name: 'Plant D', itemStyle: {color: '#6366F1'}}
            ]}]
        });
    }

    window.initializeEventCharts = function () {
        observers.forEach(function (observer) { observer.disconnect(); });
        observers = [];
        drawTimelineChart();
        drawPlantDistributionChart();
    };

    if (!window.__eventChartThemeListenerBound) {
        window.__eventChartThemeListenerBound = true;
        window.addEventListener('themechange', function () {
            if (document.getElementById('eventTimelineChart')) window.initializeEventCharts();
        });
    }

    document.addEventListener('DOMContentLoaded', window.initializeEventCharts);
}());
