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

    function drawPerformanceComparison() {
        var messages = getMessages();
        createChart('performanceComparisonChart', {
            animationDuration: 500,
            color: ['#346FB2', '#22C55E', '#F97316'],
            tooltip: {trigger: 'axis', backgroundColor: '#0F172A', borderWidth: 0, textStyle: {color: '#FFFFFF'}},
            grid: {left: 48, right: 50, top: 48, bottom: 40},
            xAxis: {type: 'category', data: ['PV', 'PCS', 'BMS', messages.powerMeter, messages.environmentModule, messages.combinerBox], axisTick: {show: false}, axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: '#64748B', fontSize: 11}},
            yAxis: [
                {type: 'value', min: 90, max: 100, interval: 2, name: messages.efficiencyAvailability + ' (%)', nameTextStyle: {color: '#94A3B8'}, axisLabel: {color: '#94A3B8', fontSize: 10, formatter: '{value}%'}, axisLine: {show: false}, axisTick: {show: false}, splitLine: {lineStyle: {color: '#E2E8F0'}}},
                {type: 'value', min: 20, max: 45, interval: 5, name: messages.temperature + ' (°C)', nameTextStyle: {color: '#94A3B8'}, axisLabel: {color: '#94A3B8', fontSize: 10, formatter: '{value}°'}, axisLine: {show: false}, axisTick: {show: false}, splitLine: {show: false}}
            ],
            series: [
                {name: messages.averageEfficiency, type: 'bar', barMaxWidth: 28, data: [97.6, 94.1, 98.7, 97.1, 96.2, 93.8], itemStyle: {borderRadius: [5, 5, 0, 0]}, label: {show: true, position: 'top', color: '#334155', fontSize: 10, fontWeight: 700, formatter: '{c}%'}},
                {name: messages.availability, type: 'bar', barMaxWidth: 28, data: [99.3, 98.2, 99.6, 99.0, 98.7, 97.4], itemStyle: {borderRadius: [5, 5, 0, 0]}, label: {show: true, position: 'top', color: '#334155', fontSize: 10, fontWeight: 700, formatter: '{c}%'}},
                {name: messages.averageTemperature, type: 'line', yAxisIndex: 1, smooth: 0.3, symbol: 'circle', symbolSize: 10, data: [32.1, 41.8, 31.7, 29.4, 28.6, 38.9], lineStyle: {width: 3}, itemStyle: {borderColor: '#FFFFFF', borderWidth: 2}, label: {show: true, position: 'top', color: '#C2410C', fontSize: 11, fontWeight: 700, formatter: '{c}°C'}}
            ]
        });
    }

    function drawStatusDistribution() {
        var messages = getMessages();
        var values = {};
        values[messages.statusNormal] = '1,420 ' + messages.unitCount + ' · 98.5%';
        values[messages.statusAttention] = '18 ' + messages.unitCount + ' · 1.2%';
        values[messages.statusFault] = '4 ' + messages.unitCount + ' · 0.3%';
        values[messages.statusInspection] = '0 ' + messages.unitCount + ' · 0.0%';
        createChart('performanceStatusChart', {
            animationDuration: 500,
            tooltip: {trigger: 'item', formatter: function (params) { return params.name + '<br><strong>' + params.value + ' ' + messages.unitCount + '</strong> (' + params.percent + '%)'; }},
            centerLabel: {value: '1,442', subtitle: messages.totalEquipment + ' (' + messages.unitCount + ')', mainFontSize: 19, mainLineHeight: 20, subtitleFontSize: 10},
            legend: {orient: 'vertical', left: '61%', top: 'center', icon: 'circle', itemWidth: 8, itemHeight: 8, itemGap: 12, textStyle: {color: '#475569', fontSize: 11}, formatter: function (name) {
                return name + '   ' + values[name];
            }},
            series: [{type: 'pie', radius: ['57%', '78%'], center: ['31%', '50%'], label: {show: false}, itemStyle: {borderColor: '#FFFFFF', borderWidth: 3}, data: [
                {value: 1420, name: messages.statusNormal, itemStyle: {color: '#22C55E'}},
                {value: 18, name: messages.statusAttention, itemStyle: {color: '#F59E0B'}},
                {value: 4, name: messages.statusFault, itemStyle: {color: '#EF4444'}},
                {value: 0, name: messages.statusInspection, itemStyle: {color: '#3B82F6'}}
            ]}]
        });
    }

    window.initializePerformanceReportCharts = function () {
        observers.forEach(function (observer) { observer.disconnect(); });
        observers = [];
        drawPerformanceComparison();
        drawStatusDistribution();
    };

    document.addEventListener('DOMContentLoaded', window.initializePerformanceReportCharts);
}());
