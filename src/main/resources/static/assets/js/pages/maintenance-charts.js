(function () {
    var observers = [];

    function messages() {
        return document.querySelector('main')?.dataset || {};
    }

    function createChart(elementId, option) {
        var element = document.getElementById(elementId);
        if (!element || typeof window.echarts === 'undefined') return;

        var existingChart = window.echarts.getInstanceByDom(element);
        if (existingChart) existingChart.dispose();

        var chart = window.echarts.init(element, null, {renderer: 'canvas'});
        chart.setOption(window.prepareDonutChartOption?.(element, option) || option);

        var observer = new ResizeObserver(function () {
            chart.resize();
            window.resizeDonutCenterLabel?.(element, chart);
        });
        observer.observe(element);
        observers.push(observer);
    }

    function drawMaintenanceTypeChart() {
        var labels = messages();
        var values = {};
        values[labels.repair] = '65 ' + labels.cases + ' · 35%';
        values[labels.inspection] = '84 ' + labels.cases + ' · 45%';
        values[labels.other] = '37 ' + labels.cases + ' · 20%';
        createChart('maintenanceTypeChart', {
            animationDuration: 450,
            tooltip: {trigger: 'item', formatter: function (params) { return params.name + '<br><strong>' + params.value + ' ' + labels.cases + '</strong> (' + params.percent + '%)'; }},
            centerLabel: {value: '186', subtitle: labels.totalWork, mainFontSize: 20, mainLineHeight: 20, subtitleFontSize: 10},
            legend: {orient: 'vertical', left: '62%', top: 'center', icon: 'circle', itemWidth: 8, itemHeight: 8, itemGap: 14, textStyle: {color: '#475569', fontSize: 11}, formatter: function (name) {
                return name + '   ' + values[name];
            }},
            series: [{type: 'pie', radius: ['57%', '78%'], center: ['32%', '50%'], label: {show: false}, itemStyle: {borderColor: '#FFFFFF', borderWidth: 3}, data: [
                {value: 65, name: labels.repair, itemStyle: {color: '#EF4444'}},
                {value: 84, name: labels.inspection, itemStyle: {color: '#346FB2'}},
                {value: 37, name: labels.other, itemStyle: {color: '#16A34A'}}
            ]}]
        });
    }

    function drawEquipmentWorkChart() {
        var labels = messages();
        createChart('maintenanceEquipmentChart', {
            animationDuration: 450,
            aria: {enabled: true, description: labels.typeChartSummary},
            tooltip: {trigger: 'axis', axisPointer: {type: 'shadow'}, valueFormatter: function (value) { return value + ' ' + labels.cases; }},
            grid: {left: 72, right: 46, top: 10, bottom: 12},
            xAxis: {type: 'value', max: 90, show: false},
            yAxis: {type: 'category', inverse: true, data: [labels.inverter, labels.panelModule, labels.combinerBox, labels.otherEquipment], axisLine: {show: false}, axisTick: {show: false}, axisLabel: {color: '#475569', fontSize: 11, fontWeight: 600}},
            series: [{
                type: 'bar',
                barWidth: 12,
                showBackground: true,
                backgroundStyle: {color: '#F1F5F9', borderRadius: 6},
                label: {show: true, position: 'right', formatter: function (params) { return params.value + ' ' + labels.cases; }, color: '#334155', fontSize: 11, fontWeight: 700},
                itemStyle: {borderRadius: 6},
                data: [
                    {value: 82, itemStyle: {color: '#346FB2'}},
                    {value: 45, itemStyle: {color: '#60A5FA'}},
                    {value: 32, itemStyle: {color: '#7DD3FC'}},
                    {value: 27, itemStyle: {color: '#94A3B8'}}
                ]
            }]
        });
    }

    window.initializeMaintenanceCharts = function () {
        observers.forEach(function (observer) { observer.disconnect(); });
        observers = [];
        drawMaintenanceTypeChart();
        drawEquipmentWorkChart();
    };

    document.addEventListener('DOMContentLoaded', window.initializeMaintenanceCharts);
}());
