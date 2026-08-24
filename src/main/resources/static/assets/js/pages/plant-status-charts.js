(function () {
    function draw(id, option) {
        var el = document.getElementById(id);
        if (!el || typeof echarts === 'undefined') return;
        var old = echarts.getInstanceByDom(el);
        if (old) old.dispose();
        var chart = echarts.init(el, null, {renderer: 'canvas'});
        chart.setOption(option);
        new ResizeObserver(function () { chart.resize(); }).observe(el);
    }
    var text = '#64748B';
    var tooltip = {trigger: 'axis', backgroundColor: '#0F172A', borderWidth: 0, textStyle: {color: '#FFFFFF'}};
    var grid = {left: 44, right: 28, top: 48, bottom: 34};
    function barOption(labels, production, capacity, pr) {
        return {
            color: ['#346FB2', '#A8C7E8', '#10B981'], tooltip: tooltip,
            legend: {top: 2, textStyle: {color: text}}, grid: grid,
            xAxis: {type: 'category', data: labels, axisTick: {show: false}, axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: text}},
            yAxis: [{type: 'value', name: 'MWh / MW', nameTextStyle: {color: text}, axisLabel: {color: text}, splitLine: {lineStyle: {color: '#E2E8F0'}}}, {type: 'value', name: 'PR (%)', min: 90, max: 100, nameTextStyle: {color: text}, axisLabel: {color: text}, splitLine: {show: false}}],
            series: [{name: '발전량', type: 'bar', barMaxWidth: 36, data: production, itemStyle: {borderRadius: [5, 5, 0, 0]}}, {name: '설비용량', type: 'bar', barMaxWidth: 36, data: capacity, itemStyle: {borderRadius: [5, 5, 0, 0]}}, {name: '성능비', type: 'line', yAxisIndex: 1, smooth: true, symbolSize: 8, data: pr, lineStyle: {width: 3}}]
        };
    }
    function donut(items, colors) {
        return {color: colors, tooltip: {trigger: 'item'}, legend: {bottom: 0, textStyle: {color: text}}, series: [{type: 'pie', radius: ['52%', '76%'], center: ['50%', '44%'], label: {show: false}, data: items}]};
    }
    var koreaMapPromise;
    function loadKoreaMap() {
        if (!koreaMapPromise) {
            koreaMapPromise = fetch('/assets/data/korea-adm1.geojson').then(function (response) {
                if (!response.ok) throw new Error('대한민국 행정 경계 데이터를 불러오지 못했습니다.');
                return response.json();
            });
        }
        return koreaMapPromise;
    }
    function drawRegionalMap() {
        var element = document.getElementById('regionalMapChart');
        if (!element || typeof echarts === 'undefined') return;
        loadKoreaMap().then(function (geoJson) {
            if (!document.body.contains(element)) return;
            echarts.registerMap('korea-adm1', geoJson);
            draw('regionalMapChart', {
                tooltip: {trigger: 'item', backgroundColor: '#0F172A', borderWidth: 0, textStyle: {color: '#FFFFFF'}},
                geo: {
                    map: 'korea-adm1', roam: false, silent: true, layoutCenter: ['46%', '50%'], layoutSize: '102%',
                    label: {show: false},
                    itemStyle: {areaColor: '#EAF2FA', borderColor: '#AFC5DB', borderWidth: 1},
                    emphasis: {disabled: true}
                },
                series: [{
                    name: '운영 발전소', type: 'effectScatter', coordinateSystem: 'geo', symbolSize: 11,
                    rippleEffect: {scale: 2.4, brushType: 'stroke'},
                    itemStyle: {shadowBlur: 6, shadowColor: 'rgba(15, 23, 42, .18)'},
                    data: [
                        {name: '전북', value: [127.15, 35.72, 2], itemStyle: {color: '#346FB2'}},
                        {name: '전남', value: [126.90, 34.82, 1], itemStyle: {color: '#10B981'}},
                        {name: '광주', value: [126.85, 35.16, 1], itemStyle: {color: '#F59E0B'}}
                    ],
                    tooltip: {formatter: function (params) { return params.name + '<br><strong>' + params.value[2] + '개소</strong>'; }}
                }]
            });
        }).catch(function () {
            if (!document.body.contains(element)) return;
            element.innerHTML = '<div class="grid h-full place-items-center rounded-xl bg-slate-50 text-sm text-slate-400">지도 데이터를 불러오지 못했습니다.</div>';
        });
    }
    window.initializePlantStatusCharts = function () {
        drawRegionalMap();
        draw('regionalStatusChart', donut([{value: 3, name: '정상'}, {value: 1, name: '주의'}, {value: 0, name: '점검'}, {value: 0, name: '중지'}], ['#10B981', '#F59E0B', '#60A5FA', '#CBD5E1']));
        draw('regionalOutputChart', barOption(['전북', '전남', '광주'], [10.8, 8.2, 5.5], [5.5, 4.0, 3.3], [99.2, 98.7, 97.6]));
        draw('plantComparisonChart', barOption(['Plant A', 'Plant B', 'Plant C'], [8.6, 7.2, 5.1], [4.5, 3.0, 2.5], [99.2, 97.8, 96.5]));
        draw('plantStatusChart', donut([{value: 2, name: '정상'}, {value: 1, name: '주의'}, {value: 0, name: '중지'}], ['#10B981', '#F59E0B', '#CBD5E1']));
        draw('plantTrendChart', {
            color: ['#346FB2', '#10B981', '#F59E0B'], tooltip: tooltip, legend: {top: 2, textStyle: {color: text}}, grid: grid,
            xAxis: {type: 'category', boundaryGap: false, data: ['06시', '08시', '10시', '12시', '14시', '16시', '18시'], axisTick: {show: false}, axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: text}},
            yAxis: {type: 'value', name: 'MWh', nameTextStyle: {color: text}, axisLabel: {color: text}, splitLine: {lineStyle: {color: '#E2E8F0'}}},
            series: [{name: 'Plant A', type: 'line', smooth: true, symbol: 'none', data: [0.2, 0.8, 1.6, 2.2, 2.0, 1.3, 0.5], areaStyle: {opacity: 0.08}, lineStyle: {width: 3}}, {name: 'Plant B', type: 'line', smooth: true, symbol: 'none', data: [0.1, 0.6, 1.3, 1.8, 1.7, 1.1, 0.4], lineStyle: {width: 3}}, {name: 'Plant C', type: 'line', smooth: true, symbol: 'none', data: [0.1, 0.4, 0.9, 1.3, 1.2, 0.8, 0.3], lineStyle: {width: 3}}]
        });
    };

    window.setPlantComparisonMetric = function (metric) {
        var element = document.getElementById('plantComparisonChart');
        if (!element || typeof echarts === 'undefined') return;
        var chart = echarts.getInstanceByDom(element);
        if (!chart) return;

        var seriesByMetric = {
            generation: ['발전량'],
            capacity: ['설비용량'],
            pr: ['성능비']
        };
        var selected = seriesByMetric[metric] || ['발전량', '설비용량', '성능비'];
        ['발전량', '설비용량', '성능비'].forEach(function (seriesName) {
            chart.dispatchAction({
                type: selected.includes(seriesName) ? 'legendSelect' : 'legendUnSelect',
                name: seriesName
            });
        });
    };
    document.addEventListener('DOMContentLoaded', window.initializePlantStatusCharts);
}());
