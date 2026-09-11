(function () {
    var observers = [];

    function getMessages() {
        return document.getElementById('reportMessages')?.dataset || {};
    }

    function createChart(elementId, option) {
        var element = document.getElementById(elementId);
        if (!element || typeof window.echarts === 'undefined') return;

        var existingChart = window.echarts.getInstanceByDom(element);
        if (existingChart) existingChart.dispose();

        var chart = window.echarts.init(element, null, {renderer: 'canvas'});
        chart.setOption(window.prepareDonutChartOption?.(element, option) || option);

        var observer = new ResizeObserver(function () { chart.resize(); window.resizeDonutCenterLabel?.(element, chart); });
        observer.observe(element);
        observers.push(observer);
    }

    function drawGenerationTrend() {
        var messages = getMessages();
        var days = Array.from({length: 31}, function (_, index) { return String(index + 1); });
        var actual = [0.61, 0.68, 0.72, 0.78, 0.84, 0.81, 0.74, 0.69, 0.65, 0.71, 0.77, 0.83, 0.79, 0.73, 0.66, 0.70, 0.75, 0.82, 0.88, 0.92, 0.85, 0.78, 0.86, 0.94, 1.02, 1.08, 1.12, 1.06, 0.98, 0.91, 0.82];
        var target = [0.74, 0.76, 0.78, 0.80, 0.81, 0.80, 0.77, 0.74, 0.70, 0.66, 0.62, 0.59, 0.58, 0.60, 0.64, 0.68, 0.72, 0.77, 0.83, 0.89, 0.96, 1.02, 1.08, 1.12, 1.15, 1.17, 1.16, 1.13, 1.08, 1.01, 0.93];
        var previous = [0.65, 0.63, 0.62, 0.61, 0.60, 0.59, 0.58, 0.59, 0.61, 0.63, 0.65, 0.66, 0.67, 0.68, 0.69, 0.70, 0.72, 0.73, 0.72, 0.70, 0.68, 0.65, 0.62, 0.58, 0.54, 0.49, 0.44, 0.39, 0.34, 0.29, 0.24];

        createChart('generationTrendChart', {
            animationDuration: 500,
            color: ['#346FB2', '#10B981', '#94A3B8'],
            tooltip: {trigger: 'axis', backgroundColor: '#0F172A', borderWidth: 0, textStyle: {color: '#FFFFFF'}, valueFormatter: function (value) { return value.toFixed(2) + ' MWh'; }},
            grid: {left: 48, right: 20, top: 22, bottom: 34},
            xAxis: {type: 'category', boundaryGap: false, data: days, axisTick: {show: false}, axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: '#94A3B8', fontSize: 10, interval: 1}},
            yAxis: {type: 'value', min: 0, max: 1.2, interval: 0.3, name: 'MWh', nameTextStyle: {color: '#94A3B8', padding: [0, 0, 0, -25]}, axisLabel: {color: '#94A3B8', fontSize: 10}, axisLine: {show: false}, axisTick: {show: false}, splitLine: {lineStyle: {color: '#E2E8F0'}}},
            series: [
                {name: messages.actualGeneration, type: 'line', smooth: 0.35, showSymbol: false, data: actual, lineStyle: {width: 3, color: '#346FB2'}, areaStyle: {color: 'rgba(52, 111, 178, 0.10)'}},
                {name: messages.targetGeneration, type: 'line', smooth: 0.35, showSymbol: false, data: target, lineStyle: {width: 2, type: 'dashed', color: '#10B981'}},
                {name: messages.previousMonthGeneration, type: 'line', smooth: 0.35, showSymbol: false, data: previous, lineStyle: {width: 2, type: 'dotted', color: '#94A3B8'}}
            ]
        });
    }

    function drawContribution() {
        createChart('generationContributionChart', {
            animationDuration: 500,
            tooltip: {trigger: 'item', formatter: '{b}<br><strong>{c} MWh</strong> ({d}%)'},
            centerLabel: {value: '24.5', subtitle: 'MWh', mainFontSize: 20, subtitleFontSize: 10},
            legend: {orient: 'vertical', left: '62%', top: 'center', icon: 'circle', itemWidth: 8, itemHeight: 8, itemGap: 14, textStyle: {color: '#475569', fontSize: 11}, formatter: function (name) {
                var values = {'Plant A': '38.0% · 9.31 MWh', 'Plant B': '26.0% · 6.37 MWh', 'Plant C': '20.0% · 4.90 MWh', 'Plant D': '16.0% · 3.92 MWh'};
                return name + '   ' + values[name];
            }},
            series: [{type: 'pie', radius: ['54%', '76%'], center: ['31%', '50%'], avoidLabelOverlap: true, label: {show: false}, itemStyle: {borderColor: '#FFFFFF', borderWidth: 3}, data: [
                {value: 9.31, name: 'Plant A', itemStyle: {color: '#346FB2'}},
                {value: 6.37, name: 'Plant B', itemStyle: {color: '#F87171'}},
                {value: 4.90, name: 'Plant C', itemStyle: {color: '#FBBF24'}},
                {value: 3.92, name: 'Plant D', itemStyle: {color: '#4ADE80'}}
            ]}]
        });
    }

    window.initializeGenerationReportCharts = function () {
        observers.forEach(function (observer) { observer.disconnect(); });
        observers = [];
        drawGenerationTrend();
        drawContribution();
    };

    document.addEventListener('DOMContentLoaded', window.initializeGenerationReportCharts);
}());
