(function () {
    function createChart(elementId, option) {
        var element = document.getElementById(elementId);
        if (!element || typeof window.echarts === 'undefined') return;

        if (element._bmsResizeObserver) {
            element._bmsResizeObserver.disconnect();
        }

        var existingChart = window.echarts.getInstanceByDom(element);
        if (existingChart) existingChart.dispose();

        var chart = window.echarts.init(element, null, {renderer: 'canvas'});
        chart.setOption(option);
        element._bmsResizeObserver = new ResizeObserver(function () { chart.resize(); });
        element._bmsResizeObserver.observe(element);
    }

    function drawCellVoltageChart() {
        var columns = Array.from({length: 16}, function (_, index) { return String(index + 1).padStart(2, '0'); });
        var rows = Array.from({length: 8}, function (_, index) { return String(index + 1).padStart(2, '0'); });
        var values = [];

        rows.forEach(function (_, rowIndex) {
            columns.forEach(function (_, columnIndex) {
                var value = 3.292 + ((rowIndex * 7 + columnIndex * 11) % 34) / 1000;
                if (rowIndex === 1 && columnIndex === 14) value = 3.364;
                if (rowIndex === 4 && columnIndex === 4) value = 3.236;
                values.push([columnIndex, rowIndex, Number(value.toFixed(3))]);
            });
        });

        createChart('bmsCellVoltageChart', {
            animationDuration: 350,
            tooltip: {
                position: 'top',
                formatter: function (params) {
                    return 'Cell ' + rows[params.value[1]] + '-' + columns[params.value[0]] + '<br><strong>' + params.value[2].toFixed(3) + ' V</strong>';
                }
            },
            grid: {top: 32, right: 12, bottom: 54, left: 32},
            xAxis: {type: 'category', data: columns, position: 'top', splitArea: {show: true}, axisTick: {show: false}, axisLine: {show: false}, axisLabel: {color: '#64748B', fontSize: 9}},
            yAxis: {type: 'category', data: rows, inverse: true, splitArea: {show: true}, axisTick: {show: false}, axisLine: {show: false}, axisLabel: {color: '#64748B', fontSize: 9}},
            visualMap: {min: 3.22, max: 3.38, calculable: false, orient: 'horizontal', left: 'center', bottom: 4, itemWidth: 10, itemHeight: 230, text: ['3.38 V', '3.22 V'], textStyle: {color: '#64748B', fontSize: 9}, inRange: {color: ['#2563EB', '#38BDF8', '#6EE7B7', '#FDE047', '#FB923C', '#EF4444']}},
            series: [{name: '셀 전압', type: 'heatmap', data: values, label: {show: true, fontSize: 8, color: '#334155', formatter: function (params) { return params.value[2].toFixed(3); }}, itemStyle: {borderColor: '#FFFFFF', borderWidth: 2, borderRadius: 3}, emphasis: {itemStyle: {shadowBlur: 8, shadowColor: 'rgba(15, 23, 42, .25)'}}}]
        });
    }

    function drawBalanceChart() {
        createChart('bmsBalanceChart', {
            animationDuration: 350,
            series: [{type: 'pie', radius: ['70%', '88%'], center: ['50%', '50%'], silent: true, label: {show: false}, data: [{value: 28, name: '밸런싱 셀', itemStyle: {color: '#10B981'}}, {value: 72, name: '일반 셀', itemStyle: {color: '#E2E8F0'}}]}]
        });
    }

    function trendOption(name, unit, color, data, min, max) {
        return {
            animationDuration: 350,
            tooltip: {trigger: 'axis', valueFormatter: function (value) { return value.toFixed(1) + ' ' + unit; }},
            grid: {top: 18, right: 12, bottom: 24, left: 38},
            xAxis: {type: 'category', boundaryGap: false, data: ['00시', '04시', '08시', '12시', '16시', '20시', '현재'], axisTick: {show: false}, axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: '#94A3B8', fontSize: 9, interval: 1}},
            yAxis: {type: 'value', min: min, max: max, splitNumber: 3, axisLabel: {color: '#94A3B8', fontSize: 9}, splitLine: {lineStyle: {color: '#E2E8F0', type: 'dashed'}}},
            series: [{name: name, type: 'line', data: data, smooth: true, showSymbol: false, lineStyle: {width: 2.5, color: color}, itemStyle: {color: color}, areaStyle: {color: color, opacity: 0.08}}]
        };
    }

    window.initializeBmsStatusCharts = function () {
        drawCellVoltageChart();
        drawBalanceChart();
        createChart('bmsSocTrendChart', trendOption('SOC', '%', '#346FB2', [74.2, 75.8, 78.1, 80.4, 81.6, 82.1, 82.6], 70, 90));
        createChart('bmsCurrentTrendChart', trendOption('팩 전류', 'A', '#8B5CF6', [8.2, 12.5, 17.4, 22.8, 19.6, 17.2, 18.6], 0, 30));
        createChart('bmsTemperatureTrendChart', trendOption('셀 온도', '°C', '#F59E0B', [25.1, 25.4, 26.1, 27.3, 28.1, 27.6, 27.2], 20, 35));
    };

    document.addEventListener('DOMContentLoaded', window.initializeBmsStatusCharts);
}());
