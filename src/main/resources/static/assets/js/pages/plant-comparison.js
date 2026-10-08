(function () {
    'use strict';

    var plantOrder = ['Plant A', 'Plant B', 'Plant C', 'Plant D'];
    var plants = {
        'Plant A': {generation: 8.6, capacity: 4.5, efficiency: 99.2, availability: 100, status: 'normal', attention: '', color: '#346FB2', trend: [0.2, 0.8, 1.6, 2.2, 2.0, 1.3, 0.5]},
        'Plant B': {generation: 7.2, capacity: 3.0, efficiency: 97.8, availability: 100, status: 'normal', attention: '', color: '#10B981', trend: [0.1, 0.6, 1.3, 1.8, 1.7, 1.1, 0.4]},
        'Plant C': {generation: 5.1, capacity: 2.5, efficiency: 96.5, availability: 88.9, status: 'attention', attention: 'pcs', color: '#F59E0B', trend: [0.1, 0.4, 0.9, 1.3, 1.2, 0.8, 0.3]},
        'Plant D': {generation: 7.2, capacity: 3.3, efficiency: 97.8, availability: 98.0, status: 'normal', attention: '', color: '#8B5CF6', trend: [0.1, 0.6, 1.2, 1.7, 1.6, 1.0, 0.4]}
    };
    var activeCharts = [];
    var textColor = '#64748B';
    var grid = {left: 48, right: 48, top: 54, bottom: 38};

    function formatMessage(template, replacements) {
        return Object.keys(replacements).reduce(function (result, key) {
            return result.replaceAll('{' + key + '}', replacements[key]);
        }, template);
    }

    function localized(root) {
        var data = root.dataset;
        return {
            normal: data.statusNormal || '정상', attention: data.statusAttention || '주의',
            generation: data.generation || '발전량', capacity: data.capacity || '설비용량',
            efficiency: data.efficiency || '성능비', availability: data.availability || '가동률',
            hours: (data.hours || '06시|08시|10시|12시|14시|16시|18시').split('|')
        };
    }

    function escapeHtml(value) {
        return String(value).replace(/[&<>'"]/g, function (character) {
            return {'&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'}[character];
        });
    }

    function selectedPlants(root) {
        return root._plantComparisonState.selected.map(function (name) {
            return Object.assign({name: name}, plants[name]);
        });
    }

    function disposeCharts() {
        activeCharts.forEach(function (entry) {
            entry.observer.disconnect();
            if (!entry.chart.isDisposed()) entry.chart.dispose();
        });
        activeCharts = [];
    }

    function drawChart(element, option) {
        if (!element || !window.echarts) return;
        var oldChart = window.echarts.getInstanceByDom(element);
        if (oldChart) oldChart.dispose();
        var chart = window.echarts.init(element, null, {renderer: 'canvas'});
        chart.setOption(window.prepareDonutChartOption?.(element, option) || option);
        var observer = new ResizeObserver(function () {
            if (document.body.contains(element) && !chart.isDisposed()) {
                chart.resize();
                window.resizeDonutCenterLabel?.(element, chart);
            }
        });
        observer.observe(element);
        activeCharts.push({chart: chart, observer: observer});
    }

    function leaders(items, property) {
        var best = Math.max.apply(null, items.map(function (item) { return item[property]; }));
        return {
            value: best,
            items: items.filter(function (item) { return item[property] === best; })
        };
    }

    function namesText(items) {
        return items.map(function (item) { return item.name; }).join(' · ');
    }

    function updateSelection(root, message) {
        var state = root._plantComparisonState;
        root.querySelectorAll('[data-plant-option]').forEach(function (button) {
            var isSelected = state.selected.includes(button.dataset.plantOption);
            button.setAttribute('aria-pressed', String(isSelected));
            button.classList.toggle('border-brand', isSelected);
            button.classList.toggle('bg-brand', isSelected);
            button.classList.toggle('font-bold', isSelected);
            button.classList.toggle('text-white', isSelected);
            button.classList.toggle('border-slate-200', !isSelected);
            button.classList.toggle('bg-white', !isSelected);
            button.classList.toggle('font-semibold', !isSelected);
            button.classList.toggle('text-slate-600', !isSelected);
            button.classList.toggle('hover:border-brand', !isSelected);
            button.classList.toggle('hover:text-brand', !isSelected);
            button.querySelector('[data-plant-check]')?.classList.toggle('hidden', !isSelected);
        });
        root.querySelector('[data-plant-selection-count]').textContent = formatMessage(root.dataset.selectionCount || '{count}/4개 선택', {count: state.selected.length});
        root.querySelector('[data-plant-selection-message]').textContent = message || root.dataset.selectionGuide || '최소 2개, 최대 4개 발전소를 선택할 수 있습니다.';
    }

    function updateSummary(root, items) {
        root.querySelector('[data-plant-count]').textContent = items.length;
        root.querySelector('[data-plant-names]').textContent = namesText(items);

        var generation = leaders(items, 'generation');
        var efficiency = leaders(items, 'efficiency');
        var averageAvailability = items.reduce(function (sum, item) { return sum + item.availability; }, 0) / items.length;
        var attention = items.filter(function (item) { return item.status === 'attention'; });
        var cards = root.querySelectorAll('[data-plant-metrics] article');
        function updateCard(index, value, detail) {
            var card = cards[index];
            if (!card) return;
            card.querySelector('.mt-2 > span:first-child').textContent = value;
            card.querySelector('.mt-1').textContent = detail;
        }
        updateCard(1, generation.value.toFixed(1), namesText(generation.items) + (generation.items.length > 1 ? ' · ' + root.dataset.sharedFirst : ''));
        updateCard(2, efficiency.value.toFixed(1), efficiency.items.length > 1 ? namesText(efficiency.items) + ' · ' + root.dataset.sharedFirst : formatMessage(root.dataset.prDetail || '{name} · 성능비', {name: namesText(efficiency.items)}));
        updateCard(3, averageAvailability.toFixed(1), root.dataset.selectedAverage);
        updateCard(4, String(attention.length), attention.length ? formatMessage(root.dataset.checkRequired || '{name} 점검 필요', {name: namesText(attention)}) : root.dataset.noAttention);

        var normalCount = items.filter(function (item) { return item.status === 'normal'; }).length;
        root.querySelector('[data-plant-status-normal]').textContent = formatMessage(root.dataset.statusCount || '{status} {count}개소', {status: root.dataset.statusNormal, count: normalCount});
        root.querySelector('[data-plant-status-attention]').textContent = formatMessage(root.dataset.statusCount || '{status} {count}개소', {status: root.dataset.statusAttention, count: attention.length});
    }

    function updateRanking(root, items) {
        var ranking = items.slice().sort(function (left, right) {
            return right.efficiency - left.efficiency || plantOrder.indexOf(left.name) - plantOrder.indexOf(right.name);
        });
        var position = 0;
        var previousValue = null;
        root.querySelector('[data-plant-ranking]').innerHTML = ranking.map(function (item, index) {
            if (item.efficiency !== previousValue) position = index + 1;
            previousValue = item.efficiency;
            var isTie = (index > 0 && ranking[index - 1].efficiency === item.efficiency)
                || (index < ranking.length - 1 && ranking[index + 1].efficiency === item.efficiency);
            var ordinal = root.dataset['rank' + position] || String(position);
            var rankLabel = isTie ? formatMessage(root.dataset.rankTie, {rank: ordinal}) : ordinal;
            return '<li><div class="flex justify-between gap-3 text-sm"><strong>' + rankLabel + '. ' + escapeHtml(item.name) + '</strong><strong class="text-brand">' + item.efficiency.toFixed(1) + '%</strong></div><div class="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><span class="block h-full rounded-full bg-brand" style="width:' + item.efficiency + '%"></span></div></li>';
        }).join('');
    }

    function updateTable(root, items) {
        var table = root.querySelector('table');
        if (!table) return;
        table.querySelector('tbody').innerHTML = items.map(function (item) {
            var isAttention = item.status === 'attention';
            var availabilityTone = isAttention ? 'text-amber-700' : 'text-emerald-700';
            var badgeTone = isAttention ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700';
            var statusLabel = isAttention ? root.dataset.statusAttention : root.dataset.statusNormal;
            return '<tr><td class="px-5 py-4 font-bold">' + escapeHtml(item.name) + '</td><td class="px-4 py-4">' + item.generation.toFixed(1) + ' MWh</td><td class="px-4 py-4">' + item.capacity.toFixed(1) + ' MW</td><td class="px-4 py-4">' + item.efficiency.toFixed(1) + '%</td><td class="px-4 py-4 font-semibold ' + availabilityTone + '">' + item.availability.toFixed(1) + '%</td><td class="px-5 py-4"><span class="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ' + badgeTone + '">' + escapeHtml(statusLabel) + '</span></td></tr>';
        }).join('');
    }

    function updateInsights(root, items) {
        var generation = leaders(items, 'generation');
        var efficiency = leaders(items, 'efficiency');
        var attention = items.filter(function (item) { return item.status === 'attention'; });
        var generationNames = namesText(generation.items);
        var efficiencyNames = namesText(efficiency.items);
        var insightItems = [
            '<strong>' + escapeHtml(root.dataset.insightGeneration) + '</strong> ' + escapeHtml(formatMessage(generation.items.length > 1 ? root.dataset.insightHighestTie : root.dataset.insightHighest, {names: generationNames, value: generation.value.toFixed(1) + ' MWh'})),
            '<strong>' + escapeHtml(root.dataset.insightEfficiency) + '</strong> ' + escapeHtml(formatMessage(efficiency.items.length > 1 ? root.dataset.insightHighestTie : root.dataset.insightHighest, {names: efficiencyNames, value: efficiency.value.toFixed(1) + '%'})),
            attention.length
                ? '<strong>' + escapeHtml(root.dataset.insightAttention) + '</strong> ' + escapeHtml(formatMessage(root.dataset.insightAttentionBody, {names: namesText(attention), detail: root.dataset.attentionPcs}))
                : '<strong>' + escapeHtml(root.dataset.insightAttention) + '</strong> ' + escapeHtml(root.dataset.insightNoAttention)
        ];
        root.querySelector('[data-plant-insights]').innerHTML = insightItems.map(function (item) {
            return '<li class="theme-comparison-insight-item rounded-xl bg-white/85 p-3">' + item + '</li>';
        }).join('');
    }

    function comparisonOption(items, metric) {
        var root = document.getElementById('plantComparisonPage');
        var i18n = localized(root);
        var selectedSeries = {
            generation: [i18n.generation],
            capacity: [i18n.capacity],
            pr: [i18n.efficiency]
        }[metric] || [i18n.generation, i18n.capacity, i18n.efficiency, i18n.availability];
        var legendSelected = {};
        [i18n.generation, i18n.capacity, i18n.efficiency, i18n.availability].forEach(function (name) { legendSelected[name] = selectedSeries.includes(name); });
        return {
            color: ['#346FB2', '#A8C7E8', '#10B981', '#F59E0B'],
            tooltip: {trigger: 'axis', backgroundColor: '#0F172A', borderWidth: 0, textStyle: {color: '#FFFFFF'}},
            legend: {top: 2, selected: legendSelected, textStyle: {color: textColor}}, grid: grid,
            xAxis: {type: 'category', data: items.map(function (item) { return item.name; }), axisTick: {show: false}, axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: textColor}},
            yAxis: [{type: 'value', name: 'MWh / MW', nameTextStyle: {color: textColor}, axisLabel: {color: textColor}, splitLine: {lineStyle: {color: '#E2E8F0'}}}, {type: 'value', name: '%', min: 80, max: 100, nameTextStyle: {color: textColor}, axisLabel: {color: textColor}, splitLine: {show: false}}],
            series: [
                {name: i18n.generation, type: 'bar', barMaxWidth: 30, data: items.map(function (item) { return item.generation; }), itemStyle: {borderRadius: [5, 5, 0, 0]}},
                {name: i18n.capacity, type: 'bar', barMaxWidth: 30, data: items.map(function (item) { return item.capacity; }), itemStyle: {borderRadius: [5, 5, 0, 0]}},
                {name: i18n.efficiency, type: 'line', yAxisIndex: 1, smooth: true, symbolSize: 8, data: items.map(function (item) { return item.efficiency; }), lineStyle: {width: 3}},
                {name: i18n.availability, type: 'line', yAxisIndex: 1, smooth: true, symbol: 'diamond', symbolSize: 8, data: items.map(function (item) { return item.availability; }), lineStyle: {width: 3, type: 'dashed'}}
            ]
        };
    }

    function drawCharts(root, items) {
        disposeCharts();
        var i18n = localized(root);
        var names = items.map(function (item) { return item.name; }).join(', ');
        var comparisonElement = root.querySelector('#plantComparisonChart');
        var statusElement = root.querySelector('#plantStatusChart');
        var trendElement = root.querySelector('#plantTrendChart');
        comparisonElement.setAttribute('aria-label', formatMessage(root.dataset.chartAria, {names: names}));
        statusElement.setAttribute('aria-label', formatMessage(root.dataset.statusChartAria, {names: names}));
        trendElement.setAttribute('aria-label', formatMessage(root.dataset.trendChartAria, {names: names}));
        drawChart(comparisonElement, comparisonOption(items, root._plantComparisonState.metric));
        drawChart(statusElement, {
            color: ['#10B981', '#F59E0B'], tooltip: {trigger: 'item'}, legend: {bottom: 0, textStyle: {color: textColor}},
            centerLabel: {value: String(items.length), subtitle: root.dataset.total || '합계', offsetY: -7},
            series: [{type: 'pie', radius: ['52%', '76%'], center: ['50%', '44%'], label: {show: false}, data: [
                {value: items.filter(function (item) { return item.status === 'normal'; }).length, name: i18n.normal},
                {value: items.filter(function (item) { return item.status === 'attention'; }).length, name: i18n.attention}
            ]}]
        });
        drawChart(trendElement, {
            color: items.map(function (item) { return item.color; }), tooltip: {trigger: 'axis', backgroundColor: '#0F172A', borderWidth: 0, textStyle: {color: '#FFFFFF'}}, legend: {top: 2, textStyle: {color: textColor}}, grid: grid,
            xAxis: {type: 'category', boundaryGap: false, data: i18n.hours, axisTick: {show: false}, axisLine: {lineStyle: {color: '#CBD5E1'}}, axisLabel: {color: textColor}},
            yAxis: {type: 'value', name: 'MWh', nameTextStyle: {color: textColor}, axisLabel: {color: textColor}, splitLine: {lineStyle: {color: '#E2E8F0'}}},
            series: items.map(function (item) { return {name: item.name, type: 'line', smooth: true, symbol: 'none', data: item.trend, areaStyle: {opacity: 0.05}, lineStyle: {width: 3}}; })
        });
    }

    function render(root, message) {
        var items = selectedPlants(root);
        updateSelection(root, message);
        updateSummary(root, items);
        updateRanking(root, items);
        updateTable(root, items);
        updateInsights(root, items);
        drawCharts(root, items);
    }

    function togglePlant(root, name) {
        var selected = root._plantComparisonState.selected;
        var index = selected.indexOf(name);
        if (index >= 0 && selected.length === 2) {
            updateSelection(root, root.dataset.minimumMessage);
            return;
        }
        if (index < 0 && selected.length === 4) {
            updateSelection(root, root.dataset.maximumMessage);
            return;
        }
        if (index >= 0) selected.splice(index, 1);
        else selected.push(name);
        selected.sort(function (left, right) { return plantOrder.indexOf(left) - plantOrder.indexOf(right); });
        render(root, selected.length === 4 ? root.dataset.maximumSelected : root.dataset.updatedMessage);
    }

    window.destroyPlantComparison = function () {
        disposeCharts();
    };

    window.initializePlantComparison = function () {
        var root = document.getElementById('plantComparisonPage');
        if (!root) return;
        if (!root._plantComparisonState) root._plantComparisonState = {selected: ['Plant A', 'Plant B', 'Plant C'], metric: 'all'};
        if (!root.dataset.plantComparisonBound) {
            root.addEventListener('click', function (event) {
                var option = event.target.closest('[data-plant-option]');
                if (option && root.contains(option)) togglePlant(root, option.dataset.plantOption);
            });
            root.addEventListener('keydown', function (event) {
                var option = event.target.closest('[data-plant-option]');
                if (!option || !root.contains(option) || (event.key !== 'Enter' && event.key !== ' ')) return;
                event.preventDefault();
                if (event.key === 'Enter') togglePlant(root, option.dataset.plantOption);
            });
            root.addEventListener('keyup', function (event) {
                var option = event.target.closest('[data-plant-option]');
                if (!option || !root.contains(option) || event.key !== ' ') return;
                event.preventDefault();
                togglePlant(root, option.dataset.plantOption);
            });
            root.dataset.plantComparisonBound = 'true';
        }
        render(root);
    };

    window.setPlantComparisonMetric = function (metric) {
        var root = document.getElementById('plantComparisonPage');
        if (!root || !root._plantComparisonState) return;
        root._plantComparisonState.metric = metric;
        drawCharts(root, selectedPlants(root));
    };

    document.addEventListener('DOMContentLoaded', window.initializePlantComparison);
}());
