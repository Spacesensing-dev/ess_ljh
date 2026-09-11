(function () {
    function createChart(elementId, option) {
        var element = document.getElementById(elementId);
        if (!element || typeof window.echarts === 'undefined') return;

        if (element._combinerResizeObserver) {
            element._combinerResizeObserver.disconnect();
        }

        var existingChart = window.echarts.getInstanceByDom(element);
        if (existingChart) existingChart.dispose();

        var chart = window.echarts.init(element, null, {renderer: 'canvas'});
        chart.setOption(window.prepareDonutChartOption?.(element, option) || option);
        element._combinerResizeObserver = new ResizeObserver(function () { chart.resize(); });
        element._combinerResizeObserver.observe(element);
    }

    function coloredValue(value, channel) {
        if (channel === 7) return {value: value, itemStyle: {color: '#F59E0B'}};
        if (channel === 18) return {value: value, itemStyle: {color: '#EF4444'}};
        return value;
    }

    function drawStringCurrentChart(root) {
        var channels = Array.from({length: 20}, function (_, index) { return String(index + 1).padStart(2, '0'); });
        var averages = [8.14, 7.92, 8.26, 8.54, 8.91, 9.28, 6.18, 8.47, 8.20, 8.72, 9.01, 8.66, 8.11, 8.42, 8.76, 9.05, 8.83, 0.00, 8.10, 8.36];
        var maximums = [9.62, 9.21, 9.74, 9.88, 10.12, 10.36, 8.11, 9.79, 9.54, 10.05, 10.23, 9.98, 9.46, 9.75, 10.02, 10.18, 9.92, 0.00, 9.43, 9.67];
        var minimums = [6.51, 6.28, 6.74, 6.95, 7.22, 7.54, 4.12, 6.88, 6.63, 7.04, 7.31, 6.92, 6.60, 6.77, 7.03, 7.26, 6.98, 0.00, 6.57, 6.79];

        createChart('combinerStringCurrentChart', {
            animationDuration: 350,
            tooltip: {trigger: 'axis', axisPointer: {type: 'shadow'}, valueFormatter: function (value) { return value.toFixed(2) + ' A'; }},
            legend: {top: 0, right: 0, itemWidth: 9, itemHeight: 9, textStyle: {color: '#64748B', fontSize: 10}},
            grid: {top: 34, right: 12, bottom: 27, left: 38},
            xAxis: {type: 'category', data: channels, axisTick: {show: false}, axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: '#94A3B8', fontSize: 8}},
            yAxis: {type: 'value', name: 'A', min: 0, max: 12, splitNumber: 4, nameTextStyle: {color: '#94A3B8', fontSize: 9}, axisLabel: {color: '#94A3B8', fontSize: 9}, splitLine: {lineStyle: {color: '#E2E8F0', type: 'dashed'}}},
            series: [
                {name: root.dataset.maximumCurrent || 'Maximum Current (A)', type: 'bar', barWidth: 14, barGap: '-100%', data: maximums, itemStyle: {color: '#DBEAFE', borderRadius: [3, 3, 0, 0]}},
                {name: root.dataset.averageCurrent || 'Average Current (A)', type: 'bar', barWidth: 8, barGap: '-100%', data: averages.map(function (value, index) { return coloredValue(value, index + 1); }), itemStyle: {color: '#346FB2', borderRadius: [2, 2, 0, 0]}, z: 3},
                {name: root.dataset.minimumCurrent || 'Minimum Current (A)', type: 'scatter', symbolSize: 5, data: minimums, itemStyle: {color: '#64748B'}, z: 4}
            ]
        });
    }

    window.initializeCombinerBoxCharts = function () {
        var root = document.getElementById('communicationsPage');
        if (!root) return;
        drawStringCurrentChart(root);
    };

    document.addEventListener('DOMContentLoaded', window.initializeCombinerBoxCharts);
}());
