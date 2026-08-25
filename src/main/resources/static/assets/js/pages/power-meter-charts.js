(function () {
    function createChart(elementId, option) {
        var element = document.getElementById(elementId);
        if (!element || typeof window.echarts === 'undefined') return;

        if (element._powerMeterResizeObserver) {
            element._powerMeterResizeObserver.disconnect();
        }

        var existingChart = window.echarts.getInstanceByDom(element);
        if (existingChart) existingChart.dispose();

        var chart = window.echarts.init(element, null, {renderer: 'canvas'});
        chart.setOption(option);
        element._powerMeterResizeObserver = new ResizeObserver(function () { chart.resize(); });
        element._powerMeterResizeObserver.observe(element);
    }

    function axisStyle() {
        return {
            axisTick: {show: false},
            axisLine: {lineStyle: {color: '#CBD5E1'}},
            axisLabel: {color: '#94A3B8', fontSize: 9}
        };
    }

    function drawPhaseChart() {
        createChart('powerMeterPhaseChart', {
            animationDuration: 350,
            color: ['#3B82F6', '#10B981', '#F97316'],
            tooltip: {trigger: 'axis', axisPointer: {type: 'shadow'}},
            legend: {top: 0, right: 0, itemWidth: 8, itemHeight: 8, textStyle: {color: '#64748B', fontSize: 9}},
            grid: {top: 34, right: 10, bottom: 24, left: 40},
            xAxis: Object.assign({type: 'category', data: ['유효전력', '무효전력', '피상전력']}, axisStyle()),
            yAxis: Object.assign({type: 'value', name: 'kW / kVar / kVA', nameTextStyle: {color: '#94A3B8', fontSize: 9}, splitLine: {lineStyle: {color: '#E2E8F0', type: 'dashed'}}}, axisStyle()),
            series: [
                {name: 'A상', type: 'bar', barMaxWidth: 18, data: [1232.1, 105.6, 1236.6], itemStyle: {borderRadius: [3, 3, 0, 0]}},
                {name: 'B상', type: 'bar', barMaxWidth: 18, data: [1012.4, 91.2, 1016.5], itemStyle: {borderRadius: [3, 3, 0, 0]}},
                {name: 'C상', type: 'bar', barMaxWidth: 18, data: [1014.2, 89.7, 1018.2], itemStyle: {borderRadius: [3, 3, 0, 0]}}
            ]
        });
    }

    function drawLoadChart() {
        createChart('powerMeterLoadChart', {
            animationDuration: 350,
            tooltip: {trigger: 'axis', valueFormatter: function (value) { return value.toLocaleString() + ' kW'; }},
            grid: {top: 20, right: 12, bottom: 25, left: 42},
            xAxis: Object.assign({type: 'category', boundaryGap: false, data: ['00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00']}, axisStyle()),
            yAxis: Object.assign({type: 'value', min: 0, max: 4200, splitNumber: 4, splitLine: {lineStyle: {color: '#E2E8F0', type: 'dashed'}}}, axisStyle()),
            series: [{name: '유효전력', type: 'line', smooth: 0.35, showSymbol: false, data: [2050, 2180, 1640, 2800, 1740, 3660, 2130, 4020, 1880, 3520, 1460, 3258.7], lineStyle: {width: 2.5, color: '#346FB2'}, itemStyle: {color: '#346FB2'}, areaStyle: {color: '#346FB2', opacity: 0.1}, markPoint: {symbolSize: 42, data: [{type: 'max', name: '최대 수요'}], label: {fontSize: 8, formatter: '{c}'}}}]
        });
    }

    function drawUsageChart() {
        createChart('powerMeterUsageChart', {
            animationDuration: 350,
            tooltip: {trigger: 'axis', axisPointer: {type: 'shadow'}, valueFormatter: function (value) { return value + ' MWh'; }},
            grid: {top: 18, right: 10, bottom: 25, left: 38},
            xAxis: Object.assign({type: 'category', data: ['04/21', '04/23', '04/25', '04/27', '04/29', '05/01', '05/03', '05/05', '05/07', '05/09', '05/11', '05/13', '05/15', '05/17'], axisLabel: {color: '#94A3B8', fontSize: 8, interval: 1}}, axisStyle()),
            yAxis: Object.assign({type: 'value', min: 0, max: 600, splitNumber: 3, splitLine: {lineStyle: {color: '#E2E8F0', type: 'dashed'}}}, axisStyle()),
            series: [{name: '일별 사용량', type: 'bar', barMaxWidth: 14, data: [270, 230, 145, 250, 288, 320, 365, 410, 530, 455, 498, 302, 350, 430], itemStyle: {color: '#3B82F6', borderRadius: [3, 3, 0, 0]}}]
        });
    }

    function drawCommunicationChart() {
        createChart('powerMeterCommunicationChart', {
            animationDuration: 350,
            tooltip: {trigger: 'item', formatter: '{b}<br><strong>{c}대 ({d}%)</strong>'},
            series: [{type: 'pie', radius: ['62%', '80%'], center: ['32%', '50%'], label: {show: false}, itemStyle: {borderColor: '#FFFFFF', borderWidth: 2}, data: [{value: 11, name: '정상', itemStyle: {color: '#22C55E'}}, {value: 1, name: '알람', itemStyle: {color: '#EF4444'}}, {value: 0, name: '통신 끊김', itemStyle: {color: '#94A3B8'}}]}]
        });
    }

    window.initializePowerMeterCharts = function () {
        drawPhaseChart();
        drawLoadChart();
        drawUsageChart();
        drawCommunicationChart();
    };

    document.addEventListener('DOMContentLoaded', window.initializePowerMeterCharts);
}());
