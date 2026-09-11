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

    function drawDailyTrend() {
        var messages = getMessages();
        var days = Array.from({length: 16}, function (_, index) { return String(index * 2 + 1) + (messages.daySuffix || ''); });
        createChart('eventReportDailyTrendChart', {
            animationDuration: 500,
            color: ['#EF4444', '#F59E0B', '#346FB2'],
            tooltip: {trigger: 'axis', backgroundColor: '#0F172A', borderWidth: 0, textStyle: {color: '#FFFFFF'}, valueFormatter: function (value) { return value + ' ' + messages.eventCountUnit; }},
            legend: {top: 0, right: 0, icon: 'roundRect', itemWidth: 10, itemHeight: 8, textStyle: {color: '#64748B', fontSize: 11}},
            grid: {left: 46, right: 18, top: 44, bottom: 38},
            xAxis: {type: 'category', data: days, axisTick: {show: false}, axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: '#64748B', fontSize: 10}},
            yAxis: {type: 'value', name: messages.occurrenceCount, minInterval: 1, nameTextStyle: {color: '#94A3B8', fontSize: 10}, axisLabel: {color: '#94A3B8', fontSize: 10}, axisLine: {show: false}, axisTick: {show: false}, splitLine: {lineStyle: {color: '#E2E8F0'}}},
            series: [
                {name: messages.eventFault, type: 'bar', stack: 'event', barMaxWidth: 25, data: [1, 0, 1, 2, 1, 0, 1, 1, 0, 2, 1, 1, 2, 1, 2, 2], itemStyle: {borderRadius: [0, 0, 0, 0]}},
                {name: messages.eventWarning, type: 'bar', stack: 'event', barMaxWidth: 25, data: [2, 3, 4, 2, 3, 4, 2, 3, 4, 5, 3, 4, 4, 3, 4, 2]},
                {name: messages.eventInformation, type: 'bar', stack: 'event', barMaxWidth: 25, data: [3, 2, 3, 4, 2, 3, 4, 3, 2, 4, 3, 5, 3, 4, 5, 3], itemStyle: {borderRadius: [4, 4, 0, 0]}}
            ]
        });
    }

    function drawSeverityDistribution() {
        var messages = getMessages();
        var values = {};
        values[messages.eventFault] = '18 ' + messages.eventCountUnit + ' · 14.5%';
        values[messages.eventWarning] = '52 ' + messages.eventCountUnit + ' · 41.9%';
        values[messages.eventInformation] = '54 ' + messages.eventCountUnit + ' · 43.6%';
        createChart('eventReportSeverityChart', {
            animationDuration: 500,
            tooltip: {trigger: 'item', formatter: function (params) { return params.name + '<br><strong>' + params.value + ' ' + messages.eventCountUnit + '</strong> (' + params.percent + '%)'; }},
            centerLabel: {value: '124', subtitle: messages.totalEvents + ' (' + messages.eventCountUnit + ')', mainFontSize: 20, subtitleFontSize: 10},
            legend: {orient: 'vertical', left: '62%', top: 'center', icon: 'circle', itemWidth: 8, itemHeight: 8, itemGap: 14, textStyle: {color: '#475569', fontSize: 11}, formatter: function (name) {
                return name + '   ' + values[name];
            }},
            series: [{type: 'pie', radius: ['57%', '78%'], center: ['32%', '50%'], label: {show: false}, itemStyle: {borderColor: '#FFFFFF', borderWidth: 3}, data: [
                {value: 18, name: messages.eventFault, itemStyle: {color: '#EF4444'}},
                {value: 52, name: messages.eventWarning, itemStyle: {color: '#F59E0B'}},
                {value: 54, name: messages.eventInformation, itemStyle: {color: '#346FB2'}}
            ]}]
        });
    }

    function drawEquipmentDistribution() {
        var messages = getMessages();
        createChart('eventReportEquipmentChart', {
            animationDuration: 500,
            tooltip: {trigger: 'axis', axisPointer: {type: 'shadow'}, formatter: function (params) { return params[0].name + '<br><strong>' + params[0].value + ' ' + messages.eventCountUnit + '</strong>'; }},
            grid: {left: 68, right: 42, top: 8, bottom: 12},
            xAxis: {type: 'value', max: 40, show: false},
            yAxis: {type: 'category', inverse: true, data: ['BMS', 'PCS', messages.inverter, messages.environmentModule, messages.other], axisTick: {show: false}, axisLine: {show: false}, axisLabel: {color: '#475569', fontSize: 11, fontWeight: 600}},
            series: [{type: 'bar', barWidth: 15, showBackground: true, backgroundStyle: {color: '#F1F5F9', borderRadius: 8}, data: [38, 31, 27, 16, 12], label: {show: true, position: 'right', color: '#334155', fontSize: 11, fontWeight: 700, formatter: function (params) { return params.value + ' ' + messages.eventCountUnit; }}, itemStyle: {color: '#346FB2', borderRadius: 8}}]
        });
    }

    window.initializeEventReportCharts = function () {
        observers.forEach(function (observer) { observer.disconnect(); });
        observers = [];
        drawDailyTrend();
        drawSeverityDistribution();
        drawEquipmentDistribution();
    };

    document.addEventListener('DOMContentLoaded', window.initializeEventReportCharts);
}());
