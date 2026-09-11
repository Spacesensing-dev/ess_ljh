(function () {
    function labels() { return document.getElementById('pvPage')?.dataset || {}; }
    function createChart(elementId, option) {
        var element = document.getElementById(elementId);
        if (!element || typeof window.echarts === 'undefined') return;

        var existingChart = window.echarts.getInstanceByDom(element);
        if (existingChart) existingChart.dispose();

        var chart = window.echarts.init(element, null, {renderer: 'canvas'});
        chart.setOption(window.prepareDonutChartOption?.(element, option) || option);
        new ResizeObserver(function () {
    function labels() { return document.getElementById('pvPage')?.dataset || {}; } chart.resize(); }).observe(element);
    }

    function drawGenerationChart() {
        createChart('pvGenerationChart', {
            animationDuration: 350,
            grid: {left: 42, right: 42, top: 22, bottom: 28},
            tooltip: {trigger: 'axis'},
            legend: {bottom: 0, itemWidth: 9, itemHeight: 9, textStyle: {color: '#64748B', fontSize: 11}},
            xAxis: {type: 'category', boundaryGap: false, data: ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00'], axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: '#94A3B8', fontSize: 10}},
            yAxis: [
                {type: 'value', name: (labels().output || '출력') + ' (kW)', min: 0, max: 160, splitNumber: 4, nameTextStyle: {color: '#346FB2', fontSize: 10}, axisLabel: {color: '#94A3B8', fontSize: 10}, splitLine: {lineStyle: {color: '#E2E8F0'}}},
                {type: 'value', name: (labels().irradiance || '일사량') + ' (W/㎡)', min: 0, max: 1000, splitNumber: 4, nameTextStyle: {color: '#F97316', fontSize: 10}, axisLabel: {color: '#94A3B8', fontSize: 10}, splitLine: {show: false}}
            ],
            series: [
                {name: labels().output || '출력', type: 'line', smooth: true, symbol: 'none', yAxisIndex: 0, lineStyle: {width: 3, color: '#346FB2'}, areaStyle: {color: 'rgba(52, 111, 178, .10)'}, data: [0, 8, 65, 112, 138, 98, 42]},
                {name: labels().irradiance || '일사량', type: 'line', smooth: true, symbol: 'none', yAxisIndex: 1, lineStyle: {width: 2.5, color: '#F59E0B'}, data: [0, 60, 520, 790, 910, 660, 310]}
            ]
        });
    }

    function drawStringPerformanceChart() {
        createChart('pvStringPerformanceChart', {
            animationDuration: 350,
            grid: {left: 36, right: 18, top: 16, bottom: 32},
            tooltip: {trigger: 'axis', axisPointer: {type: 'shadow'}},
            xAxis: {type: 'category', data: ['A1-01', 'A1-02', 'A1-03', 'A1-04', 'A2-01', 'A2-02', 'A2-03', 'A2-04'], axisTick: {show: false}, axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: '#94A3B8', fontSize: 9}},
            yAxis: {type: 'value', min: 0, max: 9, splitNumber: 3, axisLabel: {color: '#94A3B8', fontSize: 10}, splitLine: {lineStyle: {color: '#E2E8F0'}}},
            series: [{name: (labels().current || '전류') + ' (A)', type: 'bar', barMaxWidth: 18, itemStyle: {color: '#346FB2', borderRadius: [4, 4, 0, 0]}, data: [7.45, 7.31, 6.92, 5.87, 7.62, 7.17, 4.85, 7.28], markLine: {silent: true, symbol: 'none', lineStyle: {color: '#F59E0B', type: 'dashed'}, label: {formatter: (labels().average || '평균') + ' 6.81 A', color: '#B45309', fontSize: 10}, data: [{yAxis: 6.81}]}}]
        });
    }

    function drawDefectChart() {
        createChart('pvDefectChart', {
            animationDuration: 350,
            tooltip: {trigger: 'item', formatter: function (params) { return params.name + '<br/><strong>' + params.value + ' ' + (labels().unit || '개') + ' (' + params.percent + '%)</strong>'; }},
            series: [{
                type: 'pie', radius: ['58%', '76%'], center: ['50%', '50%'], label: {show: false},
                itemStyle: {borderColor: '#FFFFFF', borderWidth: 3},
                data: [
                    {value: 192, name: labels().normalThreshold || '정상 (≤3%)', itemStyle: {color: '#22C55E'}},
                    {value: 46, name: labels().warningThreshold || '주의 (3~7%)', itemStyle: {color: '#FB923C'}},
                    {value: 18, name: labels().abnormalThreshold || '이상 (>7%)', itemStyle: {color: '#EF4444'}}
                ]
            }]
        });
    }

    window.initializePvStatusCharts = function () {
        drawGenerationChart();
        drawStringPerformanceChart();
        drawDefectChart();
    };

    document.addEventListener('DOMContentLoaded', window.initializePvStatusCharts);
}());
