(function () {
    function draw(id, option) {
        var el = document.getElementById(id);
        if (!el || typeof echarts === 'undefined') return;
        var old = echarts.getInstanceByDom(el);
        if (old) old.dispose();
        var chart = echarts.init(el, null, {renderer: 'canvas'});
        chart.setOption(window.prepareDonutChartOption?.(el, option) || option);
        if (el._plantChartObserver) el._plantChartObserver.disconnect();
        el._plantChartObserver = new ResizeObserver(function () {
            if (document.body.contains(el) && !chart.isDisposed()) chart.resize();
        });
        el._plantChartObserver.observe(el);
    }
    var text = '#64748B';
    var tooltip = {trigger: 'axis', backgroundColor: '#0F172A', borderWidth: 0, textStyle: {color: '#FFFFFF'}};
    var grid = {left: 44, right: 28, top: 48, bottom: 34};
    function translations() {
        var data = document.getElementById('regionalStatusPage')?.dataset || {};
        return {
            normal: data.statusNormal || '정상', attention: data.statusAttention || '주의',
            inspection: data.statusInspection || '점검', stopped: data.statusStopped || '중지',
            generation: data.seriesGeneration || '발전량', capacity: data.seriesCapacity || '설비용량', pr: data.seriesPr || '성능비',
            regions: [data.regionJeonbuk || '전북', data.regionJeonnam || '전남', data.regionGwangju || '광주'],
            locations: [data.locationJeongeup || '전북 정읍시', data.locationNaju || '전남 나주시', data.locationGwangsan || '광주 광산구', data.locationHaenam || '전남 해남군'],
            operatingStatus: data.operatingStatus || '운영 상태',
            hours: (data.hours || '06시|08시|10시|12시|14시|16시|18시').split('|')
        };
    }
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
    function drawRegionalMap() {
        if (typeof window.cleanupRegionalLeafletMap === 'function') window.cleanupRegionalLeafletMap();
        var element = document.getElementById('regionalMapChart');
        if (!element || typeof window.L === 'undefined') return;
        if (element._regionalMapObserver) element._regionalMapObserver.disconnect();
        if (element._regionalLeafletMap) element._regionalLeafletMap.remove();
        element.replaceChildren();

        var map = window.L.map(element, {center: [35.45, 126.93], zoom: 8, minZoom: 7, maxZoom: 14, scrollWheelZoom: false});
        element._regionalLeafletMap = map;
        window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(map);

        var i18n = translations();
        [
            {name: 'Plant A', region: i18n.locations[0], position: [35.5699, 126.8561], color: '#346FB2', status: i18n.normal},
            {name: 'Plant B', region: i18n.locations[1], position: [35.0159, 126.7108], color: '#10B981', status: i18n.normal},
            {name: 'Plant C', region: i18n.locations[2], position: [35.1396, 126.7937], color: '#F59E0B', status: i18n.attention},
            {name: 'Plant D', region: i18n.locations[3], position: [34.5734, 126.5990], color: '#10B981', status: i18n.normal}
        ].forEach(function (plant) {
            var icon = window.L.divIcon({className: '', html: '<span class="regional-map-marker" style="--marker-color:' + plant.color + '">' + plant.name.slice(-1) + '</span>', iconSize: [28, 28], iconAnchor: [14, 14], popupAnchor: [0, -16]});
            window.L.marker(plant.position, {icon: icon, title: plant.name + ' · ' + plant.status})
                .bindPopup('<strong>' + plant.name + '</strong><br>' + plant.region + '<br>' + i18n.operatingStatus + ': ' + plant.status)
                .addTo(map);
        });

        var observer = new ResizeObserver(function () {
            if (document.body.contains(element)) map.invalidateSize({pan: false});
        });
        observer.observe(element);
        element._regionalMapObserver = observer;
        window.cleanupRegionalLeafletMap = function () {
            observer.disconnect();
            if (map) map.remove();
            if (element) {
                delete element._regionalMapObserver;
                delete element._regionalLeafletMap;
            }
            window.cleanupRegionalLeafletMap = null;
        };
        window.setTimeout(function () {
            if (document.body.contains(element) && element._regionalLeafletMap === map) map.invalidateSize({pan: false});
        }, 0);
    }
    window.initializePlantStatusCharts = function () {
        var i18n = translations();
        drawRegionalMap();
        draw('regionalStatusChart', donut([{value: 3, name: i18n.normal}, {value: 1, name: i18n.attention}, {value: 0, name: i18n.inspection}, {value: 0, name: i18n.stopped}], ['#10B981', '#F59E0B', '#60A5FA', '#CBD5E1']));
        var regionalOption = barOption(i18n.regions, [10.8, 8.2, 5.5], [5.5, 4.0, 3.3], [99.2, 98.7, 97.6]);
        regionalOption.series[0].name = i18n.generation;
        regionalOption.series[1].name = i18n.capacity;
        regionalOption.series[2].name = i18n.pr;
        draw('regionalOutputChart', regionalOption);
        draw('plantComparisonChart', barOption(['Plant A', 'Plant B', 'Plant C'], [8.6, 7.2, 5.1], [4.5, 3.0, 2.5], [99.2, 97.8, 96.5]));
        draw('plantStatusChart', donut([{value: 2, name: '정상'}, {value: 1, name: '주의'}, {value: 0, name: '중지'}], ['#10B981', '#F59E0B', '#CBD5E1']));
        draw('plantTrendChart', {
            color: ['#346FB2', '#10B981', '#F59E0B'], tooltip: tooltip, legend: {top: 2, textStyle: {color: text}}, grid: grid,
            xAxis: {type: 'category', boundaryGap: false, data: i18n.hours, axisTick: {show: false}, axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: text}},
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
