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

    function drawEnergyTrend() {
        createChart('essEnergyTrendChart', {
            animationDuration: 500,
            color: ['#346FB2', '#10B981', '#F59E0B'],
            tooltip: {trigger: 'axis', backgroundColor: '#0F172A', borderWidth: 0, textStyle: {color: '#FFFFFF'}, valueFormatter: function (value) { return value + ' MWh'; }},
            legend: {top: 0, right: 0, icon: 'roundRect', itemWidth: 10, itemHeight: 8, textStyle: {color: '#64748B', fontSize: 11}},
            grid: {left: 52, right: 52, top: 44, bottom: 38},
            xAxis: {type: 'category', data: ['1일', '3일', '5일', '7일', '9일', '11일', '13일', '15일', '17일', '19일', '21일', '23일', '25일', '27일', '29일', '31일'], axisTick: {show: false}, axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: '#64748B', fontSize: 10}},
            yAxis: [
                {type: 'value', name: '에너지 (MWh)', nameTextStyle: {color: '#94A3B8', fontSize: 10}, axisLabel: {color: '#94A3B8', fontSize: 10}, axisLine: {show: false}, axisTick: {show: false}, splitLine: {lineStyle: {color: '#E2E8F0'}}},
                {type: 'value', name: 'SOC (%)', min: 40, max: 100, interval: 15, nameTextStyle: {color: '#94A3B8', fontSize: 10}, axisLabel: {color: '#94A3B8', fontSize: 10, formatter: '{value}%'}, axisLine: {show: false}, axisTick: {show: false}, splitLine: {show: false}}
            ],
            series: [
                {name: '충전량', type: 'bar', barMaxWidth: 17, data: [0.42, 0.37, 0.45, 0.39, 0.48, 0.44, 0.41, 0.46, 0.43, 0.49, 0.45, 0.47, 0.40, 0.44, 0.50, 0.43], itemStyle: {borderRadius: [4, 4, 0, 0]}},
                {name: '방전량', type: 'bar', barMaxWidth: 17, data: [0.38, 0.34, 0.41, 0.36, 0.44, 0.40, 0.37, 0.42, 0.39, 0.45, 0.41, 0.43, 0.37, 0.40, 0.46, 0.39], itemStyle: {borderRadius: [4, 4, 0, 0]}},
                {name: '평균 SOC', type: 'line', yAxisIndex: 1, smooth: 0.35, symbol: 'circle', symbolSize: 7, data: [70, 68, 74, 71, 76, 73, 69, 75, 72, 78, 74, 77, 71, 73, 79, 72], lineStyle: {width: 2.5}, itemStyle: {borderColor: '#FFFFFF', borderWidth: 2}}
            ]
        });
    }

    function drawModeDistribution() {
        createChart('essModeDistributionChart', {
            animationDuration: 500,
            tooltip: {trigger: 'item', formatter: '{b}<br><strong>{c}시간</strong> ({d}%)'},
            title: {text: '744', subtext: '운전 시간(h)', left: '32%', top: '38%', textAlign: 'center', textStyle: {color: '#0F172A', fontSize: 20, fontWeight: 800}, subtextStyle: {color: '#94A3B8', fontSize: 10, lineHeight: 17}},
            legend: {orient: 'vertical', left: '62%', top: 'center', icon: 'circle', itemWidth: 8, itemHeight: 8, itemGap: 13, textStyle: {color: '#475569', fontSize: 11}, formatter: function (name) {
                var values = {'충전': '238h · 32.0%', '방전': '221h · 29.7%', '대기': '267h · 35.9%', '점검': '18h · 2.4%'};
                return name + '   ' + values[name];
            }},
            series: [{type: 'pie', radius: ['57%', '78%'], center: ['32%', '50%'], label: {show: false}, itemStyle: {borderColor: '#FFFFFF', borderWidth: 3}, data: [
                {value: 238, name: '충전', itemStyle: {color: '#346FB2'}},
                {value: 221, name: '방전', itemStyle: {color: '#10B981'}},
                {value: 267, name: '대기', itemStyle: {color: '#94A3B8'}},
                {value: 18, name: '점검', itemStyle: {color: '#F59E0B'}}
            ]}]
        });
    }

    function drawContribution() {
        createChart('essContributionChart', {
            animationDuration: 500,
            tooltip: {trigger: 'axis', axisPointer: {type: 'shadow'}, formatter: function (params) { return params[0].name + '<br><strong>' + params[0].value + '%</strong>'; }},
            grid: {left: 72, right: 44, top: 8, bottom: 12},
            xAxis: {type: 'value', max: 35, show: false},
            yAxis: {type: 'category', inverse: true, data: ['ESS-A-01', 'ESS-A-02', 'ESS-B-01', 'ESS-C-01', '기타'], axisTick: {show: false}, axisLine: {show: false}, axisLabel: {color: '#475569', fontSize: 11, fontWeight: 600}},
            series: [{type: 'bar', barWidth: 15, showBackground: true, backgroundStyle: {color: '#F1F5F9', borderRadius: 8}, data: [31.8, 27.4, 21.6, 14.2, 5.0], label: {show: true, position: 'right', color: '#334155', fontSize: 11, fontWeight: 700, formatter: '{c}%'}, itemStyle: {color: '#346FB2', borderRadius: 8}}]
        });
    }

    window.initializeEssReportCharts = function () {
        observers.forEach(function (observer) { observer.disconnect(); });
        observers = [];
        drawEnergyTrend();
        drawModeDistribution();
        drawContribution();
    };

    document.addEventListener('DOMContentLoaded', window.initializeEssReportCharts);
}());
