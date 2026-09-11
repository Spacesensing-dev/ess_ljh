(function () {
    var resizeObserver;

    function initializeOutputChart(root) {
        var element = document.getElementById('inverterOutputChart');
        if (!element || typeof window.echarts === 'undefined') return;

        var existingChart = window.echarts.getInstanceByDom(element);
        if (existingChart) existingChart.dispose();
        if (resizeObserver) resizeObserver.disconnect();

        var chart = window.echarts.init(element, null, {renderer: 'canvas'});
        chart.setOption({
            animationDuration: 400,
            color: ['#346FB2'],
            grid: {left: 36, right: 10, top: 18, bottom: 28},
            tooltip: {
                trigger: 'axis',
                valueFormatter: function (value) { return value + ' kW'; }
            },
            xAxis: {
                type: 'category',
                boundaryGap: false,
                data: ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00', '24:00'],
                axisLine: {lineStyle: {color: '#CBD5E1'}},
                axisTick: {show: false},
                axisLabel: {color: '#94A3B8', fontSize: 9, interval: 2}
            },
            yAxis: {
                type: 'value',
                min: 0,
                max: 500,
                splitNumber: 2,
                axisLabel: {color: '#94A3B8', fontSize: 9},
                splitLine: {lineStyle: {color: '#E2E8F0', type: 'dashed'}}
            },
            series: [{
                name: root.dataset.output || 'Output',
                type: 'line',
                smooth: 0.25,
                symbol: 'circle',
                symbolSize: 5,
                lineStyle: {width: 2.5},
                itemStyle: {color: '#346FB2'},
                areaStyle: {color: 'rgba(52, 111, 178, 0.10)'},
                data: [0, 0, 84, 226, 365, 298, 410, 182, 0]
            }]
        });

        resizeObserver = new ResizeObserver(function () { chart.resize(); });
        resizeObserver.observe(element);
    }

    window.initializeInverterListCharts = function () {
        var root = document.getElementById('inverterListPage');
        if (!root) return;
        initializeOutputChart(root);
    };

    document.addEventListener('DOMContentLoaded', window.initializeInverterListCharts);
}());
