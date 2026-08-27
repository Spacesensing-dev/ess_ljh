(function () {
    var observers = [];

    function createChart(elementId, option) {
        var element = document.getElementById(elementId);
        if (!element || typeof window.echarts === 'undefined') return;

        var existingChart = window.echarts.getInstanceByDom(element);
        if (existingChart) existingChart.dispose();

        var chart = window.echarts.init(element, null, {renderer: 'canvas'});
        chart.setOption(option);

        var observer = new ResizeObserver(function () { chart.resize(); });
        observer.observe(element);
        observers.push(observer);
    }

    function drawDailyTrend() {
        createChart('eventReportDailyTrendChart', {
            animationDuration: 500,
            color: ['#EF4444', '#F59E0B', '#346FB2'],
            tooltip: {trigger: 'axis', backgroundColor: '#0F172A', borderWidth: 0, textStyle: {color: '#FFFFFF'}, valueFormatter: function (value) { return value + '건'; }},
            legend: {top: 0, right: 0, icon: 'roundRect', itemWidth: 10, itemHeight: 8, textStyle: {color: '#64748B', fontSize: 11}},
            grid: {left: 46, right: 18, top: 44, bottom: 38},
            xAxis: {type: 'category', data: ['1일', '3일', '5일', '7일', '9일', '11일', '13일', '15일', '17일', '19일', '21일', '23일', '25일', '27일', '29일', '31일'], axisTick: {show: false}, axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: '#64748B', fontSize: 10}},
            yAxis: {type: 'value', name: '발생 건수', minInterval: 1, nameTextStyle: {color: '#94A3B8', fontSize: 10}, axisLabel: {color: '#94A3B8', fontSize: 10}, axisLine: {show: false}, axisTick: {show: false}, splitLine: {lineStyle: {color: '#E2E8F0'}}},
            series: [
                {name: '장애', type: 'bar', stack: 'event', barMaxWidth: 25, data: [1, 0, 1, 2, 1, 0, 1, 1, 0, 2, 1, 1, 2, 1, 2, 2], itemStyle: {borderRadius: [0, 0, 0, 0]}},
                {name: '경고', type: 'bar', stack: 'event', barMaxWidth: 25, data: [2, 3, 4, 2, 3, 4, 2, 3, 4, 5, 3, 4, 4, 3, 4, 2]},
                {name: '정보', type: 'bar', stack: 'event', barMaxWidth: 25, data: [3, 2, 3, 4, 2, 3, 4, 3, 2, 4, 3, 5, 3, 4, 5, 3], itemStyle: {borderRadius: [4, 4, 0, 0]}}
            ]
        });
    }

    function drawSeverityDistribution() {
        createChart('eventReportSeverityChart', {
            animationDuration: 500,
            tooltip: {trigger: 'item', formatter: '{b}<br><strong>{c}건</strong> ({d}%)'},
            title: {text: '124', subtext: '총 이벤트', left: '32%', top: '38%', textAlign: 'center', textStyle: {color: '#0F172A', fontSize: 20, fontWeight: 800}, subtextStyle: {color: '#94A3B8', fontSize: 10, lineHeight: 17}},
            legend: {orient: 'vertical', left: '62%', top: 'center', icon: 'circle', itemWidth: 8, itemHeight: 8, itemGap: 14, textStyle: {color: '#475569', fontSize: 11}, formatter: function (name) {
                var values = {'장애': '18건 · 14.5%', '경고': '52건 · 41.9%', '정보': '54건 · 43.6%'};
                return name + '   ' + values[name];
            }},
            series: [{type: 'pie', radius: ['57%', '78%'], center: ['32%', '50%'], label: {show: false}, itemStyle: {borderColor: '#FFFFFF', borderWidth: 3}, data: [
                {value: 18, name: '장애', itemStyle: {color: '#EF4444'}},
                {value: 52, name: '경고', itemStyle: {color: '#F59E0B'}},
                {value: 54, name: '정보', itemStyle: {color: '#346FB2'}}
            ]}]
        });
    }

    function drawEquipmentDistribution() {
        createChart('eventReportEquipmentChart', {
            animationDuration: 500,
            tooltip: {trigger: 'axis', axisPointer: {type: 'shadow'}, formatter: function (params) { return params[0].name + '<br><strong>' + params[0].value + '건</strong>'; }},
            grid: {left: 68, right: 42, top: 8, bottom: 12},
            xAxis: {type: 'value', max: 40, show: false},
            yAxis: {type: 'category', inverse: true, data: ['BMS', 'PCS', '인버터', '환경모듈', '기타'], axisTick: {show: false}, axisLine: {show: false}, axisLabel: {color: '#475569', fontSize: 11, fontWeight: 600}},
            series: [{type: 'bar', barWidth: 15, showBackground: true, backgroundStyle: {color: '#F1F5F9', borderRadius: 8}, data: [38, 31, 27, 16, 12], label: {show: true, position: 'right', color: '#334155', fontSize: 11, fontWeight: 700, formatter: '{c}건'}, itemStyle: {color: '#346FB2', borderRadius: 8}}]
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
