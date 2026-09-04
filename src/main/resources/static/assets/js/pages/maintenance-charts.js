(function () {
    var observers = [];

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
        createChart('maintenanceTypeChart', {
            animationDuration: 450,
            tooltip: {trigger: 'item', formatter: '{b}<br><strong>{c}건</strong> ({d}%)'},
            centerLabel: {value: '186', subtitle: '총 작업', mainFontSize: 20, mainLineHeight: 20, subtitleFontSize: 10},
            legend: {orient: 'vertical', left: '62%', top: 'center', icon: 'circle', itemWidth: 8, itemHeight: 8, itemGap: 14, textStyle: {color: '#475569', fontSize: 11}, formatter: function (name) {
                var values = {'고장 수리': '65건 · 35%', '정기 점검': '84건 · 45%', '기타': '37건 · 20%'};
                return name + '   ' + values[name];
            }},
            series: [{type: 'pie', radius: ['57%', '78%'], center: ['32%', '50%'], label: {show: false}, itemStyle: {borderColor: '#FFFFFF', borderWidth: 3}, data: [
                {value: 65, name: '고장 수리', itemStyle: {color: '#EF4444'}},
                {value: 84, name: '정기 점검', itemStyle: {color: '#346FB2'}},
                {value: 37, name: '기타', itemStyle: {color: '#16A34A'}}
            ]}]
        });
    }

    function drawEquipmentWorkChart() {
        createChart('maintenanceEquipmentChart', {
            animationDuration: 450,
            aria: {enabled: true, description: '설비별 작업 건수는 인버터 82건, 패널 및 모듈 45건, 접속함 32건, 기타 설비 27건입니다.'},
            tooltip: {trigger: 'axis', axisPointer: {type: 'shadow'}, valueFormatter: function (value) { return value + '건'; }},
            grid: {left: 72, right: 46, top: 10, bottom: 12},
            xAxis: {type: 'value', max: 90, show: false},
            yAxis: {type: 'category', inverse: true, data: ['인버터', '패널/모듈', '접속함', '기타 설비'], axisLine: {show: false}, axisTick: {show: false}, axisLabel: {color: '#475569', fontSize: 11, fontWeight: 600}},
            series: [{
                type: 'bar',
                barWidth: 12,
                showBackground: true,
                backgroundStyle: {color: '#F1F5F9', borderRadius: 6},
                label: {show: true, position: 'right', formatter: '{c}건', color: '#334155', fontSize: 11, fontWeight: 700},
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
