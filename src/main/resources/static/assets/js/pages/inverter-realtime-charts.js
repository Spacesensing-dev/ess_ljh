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

    function drawOutputChart(root) {
        var times = ['10:00', '10:05', '10:10', '10:15', '10:20', '10:25', '10:30', '10:35', '10:40', '10:45', '10:50', '10:55', '11:00', '11:05', '11:10'];
        createChart('inverterRealtimeOutputChart', {
            animationDuration: 450,
            color: ['#3B82F6', '#22C55E', '#F97316', '#F87171'],
            grid: {left: 48, right: 18, top: 46, bottom: 34},
            legend: {top: 0, right: 0, itemWidth: 12, itemHeight: 4, textStyle: {color: '#64748B', fontSize: 10}},
            tooltip: {trigger: 'axis', valueFormatter: function (value) { return value + ' kW'; }},
            xAxis: {type: 'category', boundaryGap: false, data: times, axisTick: {show: false}, axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: '#94A3B8', fontSize: 9, interval: 6}},
            yAxis: {type: 'value', name: root.dataset.yAxis || 'Output (kW)', min: 0, max: 600, splitNumber: 4, nameTextStyle: {color: '#64748B', fontSize: 10}, axisLabel: {color: '#94A3B8', fontSize: 9}, splitLine: {lineStyle: {color: '#E2E8F0'}}},
            series: [
                {name: 'INV-01', type: 'line', smooth: 0.2, showSymbol: false, lineStyle: {width: 2.5}, data: [312, 318, 286, 290, 326, 281, 292, 330, 286, 274, 322, 280, 272, 310, 286]},
                {name: 'INV-02', type: 'line', smooth: 0.2, showSymbol: false, lineStyle: {width: 2.5}, data: [268, 258, 214, 220, 250, 210, 256, 205, 244, 242, 218, 260, 211, 238, 240]},
                {name: 'INV-03', type: 'line', smooth: 0.2, showSymbol: false, lineStyle: {width: 2.5}, data: [190, 174, 142, 180, 160, 198, 197, 190, 166, 138, 180, 191, 160, 161, 184]},
                {name: 'INV-04', type: 'line', smooth: 0.2, showSymbol: false, lineStyle: {width: 2.5}, data: [91, 106, 95, 82, 77, 72, 91, 96, 110, 109, 96, 94, 98, 73, 115]}
            ]
        });
    }

    function drawStatusChart(root) {
        createChart('inverterRealtimeStatusChart', {
            animationDuration: 450,
            tooltip: {trigger: 'item', formatter: function (params) { return (root.dataset.statusTooltip || '{name}: {value} Units ({percent}%)').replace('{name}', params.name).replace('{value}', params.value).replace('{percent}', params.percent); }},
            series: [{
                type: 'pie',
                radius: ['62%', '82%'],
                center: ['50%', '46%'],
                label: {show: false},
                itemStyle: {borderColor: '#FFFFFF', borderWidth: 3},
                data: [
                    {value: 22, name: root.dataset.running || 'Running', itemStyle: {color: '#22C55E'}},
                    {value: 3, name: root.dataset.warning || 'Warning', itemStyle: {color: '#F59E0B'}},
                    {value: 1, name: root.dataset.fault || 'Fault', itemStyle: {color: '#EF4444'}},
                    {value: 2, name: root.dataset.standby || 'Standby', itemStyle: {color: '#94A3B8'}}
                ]
            }]
        });
    }

    window.initializeInverterRealtimeCharts = function () {
        var root = document.getElementById('inverterRealtimePage');
        if (!root) return;
        observers.forEach(function (observer) { observer.disconnect(); });
        observers = [];
        drawOutputChart(root);
        drawStatusChart(root);
    };

    document.addEventListener('DOMContentLoaded', window.initializeInverterRealtimeCharts);
}());
