(function () {
    function createChart(elementId, option) {
        var element = document.getElementById(elementId);
        if (!element || typeof window.echarts === 'undefined') return;

        if (element._environmentResizeObserver) {
            element._environmentResizeObserver.disconnect();
        }

        var existingChart = window.echarts.getInstanceByDom(element);
        if (existingChart) existingChart.dispose();

        var chart = window.echarts.init(element, null, {renderer: 'canvas'});
        chart.setOption(window.prepareDonutChartOption?.(element, option) || option);
        element._environmentResizeObserver = new ResizeObserver(function () { chart.resize(); });
        element._environmentResizeObserver.observe(element);
    }

    function categoryAxis(data) {
        return {type: 'category', boundaryGap: false, data: data, axisTick: {show: false}, axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: '#94A3B8', fontSize: 9}};
    }

    function valueAxis(name, min, max, position) {
        return {type: 'value', name: name, min: min, max: max, position: position || 'left', nameTextStyle: {color: '#94A3B8', fontSize: 9}, axisLabel: {color: '#94A3B8', fontSize: 9}, splitLine: {lineStyle: {color: '#E2E8F0', type: 'dashed'}}};
    }

    function drawEnvironmentTrendChart() {
        createChart('environmentTrendChart', {
            animationDuration: 350,
            color: ['#EF4444', '#F59E0B', '#3B82F6', '#10B981', '#EAB308'],
            tooltip: {trigger: 'axis'},
            legend: {top: 0, left: 0, itemWidth: 8, itemHeight: 8, itemGap: 10, textStyle: {color: '#64748B', fontSize: 9}},
            grid: {top: 38, right: 42, bottom: 26, left: 42},
            xAxis: categoryAxis(['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00', '24:00']),
            yAxis: [valueAxis('온도·습도·풍속', 0, 60), valueAxis('일사량 W/m²', 0, 800, 'right')],
            series: [
                {name: '외기온도', type: 'line', smooth: true, showSymbol: false, data: [18.4, 17.8, 18.6, 21.5, 24.3, 25.1, 23.6, 21.2, 19.6]},
                {name: '모듈온도', type: 'line', smooth: true, showSymbol: false, data: [18.8, 18.1, 19.4, 25.7, 31.8, 36.2, 34.1, 26.4, 21.1]},
                {name: '습도', type: 'line', smooth: true, showSymbol: false, data: [48.2, 52.1, 55.6, 49.2, 42.8, 39.4, 43.1, 47.6, 50.2]},
                {name: '풍속', type: 'line', smooth: true, showSymbol: false, data: [1.2, 1.0, 1.4, 2.1, 2.7, 3.2, 2.8, 1.9, 1.5]},
                {name: '일사량', type: 'line', yAxisIndex: 1, smooth: true, showSymbol: false, data: [0, 0, 32, 318, 574, 712, 642, 184, 0], lineStyle: {width: 3}, areaStyle: {opacity: 0.08}}
            ]
        });
    }

    function drawPvCorrelationChart() {
        var points = [[42, 36], [95, 88], [148, 122], [212, 188], [278, 236], [346, 302], [415, 354], [486, 418], [538, 452], [604, 520], [658, 568], [712, 625], [768, 681], [824, 728], [886, 782], [942, 846], [1010, 908]];
        createChart('environmentPvCorrelationChart', {
            animationDuration: 350,
            tooltip: {trigger: 'item', formatter: function (params) { return '일사량 <strong>' + params.value[0] + ' W/m²</strong><br>PV 출력 <strong>' + params.value[1] + ' kW</strong>'; }},
            grid: {top: 18, right: 14, bottom: 34, left: 46},
            xAxis: {type: 'value', name: '일사량(W/m²)', min: 0, max: 1100, nameLocation: 'middle', nameGap: 24, nameTextStyle: {color: '#64748B', fontSize: 9}, axisLabel: {color: '#94A3B8', fontSize: 9}, splitLine: {lineStyle: {color: '#E2E8F0'}}},
            yAxis: {type: 'value', name: 'PV 출력(kW)', min: 0, max: 1000, nameTextStyle: {color: '#64748B', fontSize: 9}, axisLabel: {color: '#94A3B8', fontSize: 9}, splitLine: {lineStyle: {color: '#E2E8F0'}}},
            series: [{name: '실측 데이터', type: 'scatter', symbolSize: 9, data: points, itemStyle: {color: '#346FB2', opacity: 0.78}}, {name: '추세선', type: 'line', showSymbol: false, silent: true, data: [[0, 0], [1050, 940]], lineStyle: {color: '#93C5FD', width: 2, type: 'dashed'}}]
        });
    }

    function drawSensorLocationChart() {
        var baseAxis = {type: 'value', min: 0, max: 100, show: false};
        createChart('environmentSensorLocationChart', {
            animationDuration: 350,
            grid: {top: 8, right: 8, bottom: 8, left: 8},
            xAxis: baseAxis,
            yAxis: baseAxis,
            series: [
                {type: 'scatter', name: '정상', symbolSize: 30, data: [[24, 70, '01'], [65, 61, '02'], [48, 29, '03'], [82, 43, '04'], [17, 32, '05']], label: {show: true, formatter: function (params) { return params.value[2]; }, color: '#FFFFFF', fontSize: 9, fontWeight: 'bold'}, itemStyle: {color: '#22C55E', borderColor: '#FFFFFF', borderWidth: 2}},
                {type: 'scatter', name: '알람', symbolSize: 30, data: [[78, 22, '06']], label: {show: true, formatter: function (params) { return params.value[2]; }, color: '#FFFFFF', fontSize: 9, fontWeight: 'bold'}, itemStyle: {color: '#EF4444', borderColor: '#FFFFFF', borderWidth: 2}},
                {type: 'scatter', name: '통신 끊김', symbolSize: 30, data: [[37, 45, '12']], label: {show: true, formatter: function (params) { return params.value[2]; }, color: '#FFFFFF', fontSize: 9, fontWeight: 'bold'}, itemStyle: {color: '#94A3B8', borderColor: '#FFFFFF', borderWidth: 2}}
            ],
            graphic: [{type: 'rect', left: '4%', top: '5%', shape: {width: 320, height:210, r: 8}, style: {fill: '#E8F0E8', stroke: '#CBD5E1', lineWidth: 1}}, {type: 'text', left: 'center', top: 'middle', style: {text: 'Plant A 센서 배치도', fill: '#64748B', font: '600 13px sans-serif'}}]
        });
    }

    window.initializeEnvironmentCharts = function () {
        drawEnvironmentTrendChart();
        drawPvCorrelationChart();
        drawSensorLocationChart();
    };

    document.addEventListener('DOMContentLoaded', window.initializeEnvironmentCharts);
}());
