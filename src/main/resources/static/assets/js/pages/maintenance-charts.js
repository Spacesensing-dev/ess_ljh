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

    function drawMaintenanceTypeChart() {
        createChart('maintenanceTypeChart', {
            animationDuration: 450,
            tooltip: {trigger: 'item', formatter: '{b}<br><strong>{c}건</strong> ({d}%)'},
            title: {text: '186', subtext: '총 작업', left: '32%', top: '37%', textAlign: 'center', textStyle: {color: '#0F172A', fontSize: 20, fontWeight: 800}, subtextStyle: {color: '#94A3B8', fontSize: 10, lineHeight: 17}},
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

    window.initializeMaintenanceCharts = function () {
        observers.forEach(function (observer) { observer.disconnect(); });
        observers = [];
        drawMaintenanceTypeChart();
    };

    document.addEventListener('DOMContentLoaded', window.initializeMaintenanceCharts);
}());
