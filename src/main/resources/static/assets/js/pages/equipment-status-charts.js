(function () {
    function drawEquipmentTypeChart() {
        var element = document.getElementById('equipmentTypeChart');
        if (!element || typeof echarts === 'undefined') return;
        var labels = document.getElementById('equipmentListPage')?.dataset || {};

        var oldChart = echarts.getInstanceByDom(element);
        if (oldChart) oldChart.dispose();

        var chart = echarts.init(element, null, {renderer: 'canvas'});
        chart.setOption({
            color: ['#346FB2', '#8B5CF6', '#10B981', '#F59E0B', '#F43F5E', '#CBD5E1'],
            tooltip: {trigger: 'item', formatter: function (params) { return params.name + '<br><strong>' + params.value + ' ' + (labels.unit || '대') + ' (' + params.percent + '%)</strong>'; }},
            legend: {orient: 'vertical', right: 0, top: 'middle', itemWidth: 9, itemHeight: 9, textStyle: {color: '#475569', fontSize: 11}},
            series: [{
                name: labels.typeLabel || '설비 유형', type: 'pie', radius: ['55%', '76%'], center: ['30%', '50%'],
                avoidLabelOverlap: false, label: {show: false}, emphasis: {scale: true, scaleSize: 4},
                data: [
                    {value: 80, name: 'PV'}, {value: 30, name: 'PCS'}, {value: 16, name: 'BMS'},
                    {value: 20, name: labels.powerMeter || '전력량계'}, {value: 20, name: labels.environment || '환경모듈'}, {value: 20, name: labels.combiner || '접속반'}
                ]
            }]
        });

        new ResizeObserver(function () { chart.resize(); }).observe(element);
    }

    window.initializeEquipmentStatusCharts = function () {
        drawEquipmentTypeChart();
    };

    document.addEventListener('DOMContentLoaded', window.initializeEquipmentStatusCharts);
}());
