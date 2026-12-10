(function () {
    var resizeObserver = null;

    function showSelectedPlant() {
        const summary = document.getElementById('plantSummary');
        if (!summary) return;
        const plants = Array.from(document.querySelectorAll('tr[data-plant]'));
        const requested = new URLSearchParams(window.location.search).get('plant');
        const selected = plants.find(row => row.dataset.plant === requested) || plants[0];
        if (!selected) return;
        for (const row of plants) {
            row.classList.toggle('bg-brand/10', row === selected);
            const link = row.querySelector('[data-plant-shortcut]');
            if (row === selected) link.setAttribute('aria-current', 'true');
            else link.removeAttribute('aria-current');
        }
        summary.querySelector('[data-plant-name]').textContent = selected.dataset.plant;
        const fields = {location: 1, capacity: 2, power: 3, generation: 4, status: 7, time: 8};
        for (const [name, column] of Object.entries(fields)) {
            summary.querySelector('[data-plant-' + name + ']').textContent = selected.cells[column].textContent.trim();
        }
        summary.querySelector('[data-plant-badge]').replaceChildren(selected.querySelector('[data-theme-status]').cloneNode(true));
    }

    function drawGoalAchievementChart() {
        var element = document.getElementById('plantGoalAchievementChart');
        if (!element || typeof window.echarts === 'undefined') return;

        if (resizeObserver) resizeObserver.disconnect();
        var existingChart = window.echarts.getInstanceByDom(element);
        if (existingChart) existingChart.dispose();

        var chart = window.echarts.init(element, null, {renderer: 'canvas'});
        var description = element.dataset.chartDescription || '금일 목표 달성률은 Plant A 102퍼센트, Plant B 98퍼센트, Plant C 81퍼센트로 확인 필요, Plant D 94퍼센트입니다.';
        var reviewRequired = element.dataset.reviewRequired || '확인 필요';
        chart.setOption({
            animationDuration: 400,
            aria: {
                enabled: true,
                description: description
            },
            tooltip: {
                trigger: 'axis',
                axisPointer: {type: 'shadow'},
                formatter: function (params) {
                    var point = params[0];
                    return point.name + '<br><strong>' + point.value + '%</strong>' + (point.name === 'Plant C' ? ' · ' + reviewRequired : '');
                }
            },
            grid: {left: 62, right: 88, top: 8, bottom: 10},
            xAxis: {type: 'value', min: 0, max: 110, show: false},
            yAxis: {
                type: 'category',
                inverse: true,
                data: ['Plant A', 'Plant B', 'Plant C', 'Plant D'],
                axisLine: {show: false},
                axisTick: {show: false},
                axisLabel: {color: '#334155', fontSize: 11, fontWeight: 600}
            },
            series: [{
                type: 'bar',
                barWidth: 12,
                showBackground: true,
                backgroundStyle: {color: '#F1F5F9', borderRadius: 6},
                label: {
                    show: true,
                    position: 'right',
                    color: '#334155',
                    fontSize: 11,
                    fontWeight: 700,
                    formatter: function (params) { return params.value + '%' + (params.name === 'Plant C' ? ' · ' + reviewRequired : ''); }
                },
                itemStyle: {borderRadius: 6},
                data: [
                    {value: 102, itemStyle: {color: '#346FB2'}},
                    {value: 98, itemStyle: {color: '#10B981'}},
                    {value: 81, itemStyle: {color: '#F59E0B'}},
                    {value: 94, itemStyle: {color: '#0EA5E9'}}
                ]
            }]
        });

        resizeObserver = new ResizeObserver(function () {
            if (document.body.contains(element)) chart.resize();
        });
        resizeObserver.observe(element);
    }

    window.initializePlantListCharts = function () {
        showSelectedPlant();
        drawGoalAchievementChart();
    };
    document.addEventListener('DOMContentLoaded', window.initializePlantListCharts);
}());
