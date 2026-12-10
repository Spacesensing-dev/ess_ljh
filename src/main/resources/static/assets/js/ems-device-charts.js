const colors = ['#9abfff', '#79dfc6', '#ffca94', '#c7adff'];
const muted = '#bec8df';
const chartGrid = '#b6c6f025';
const clock = new Intl.DateTimeFormat('ko-KR', {timeZone: 'Asia/Seoul', hourCycle: 'h23',
    hour: '2-digit', minute: '2-digit', second: '2-digit'});
const day = new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Seoul'});
const decimal = new Intl.NumberFormat('ko-KR', {maximumFractionDigits: 3});
const labels = {
    line: '선 그래프', area: '영역 그래프', step: '계단 그래프', state: '구간 막대',
    bar: '막대 그래프', gauge: '게이지', scatter: '산점도', event: '이벤트 타임라인', interval: '막대 그래프',
    boxplot: '상자 그림', heatmap: '히트맵', pictorialBar: '픽토리얼 막대', donut: '도넛', sankey: '생키', treemap: '트리맵'
};
const tooltip = {renderMode: 'richText', backgroundColor: '#22283c', borderColor: '#56637d', textStyle: {color: '#f1f3ff'}};
const grid = {left: 12, right: 25, top: 52, bottom: 12, containLabel: true};
const base = {color: colors, animation: false, textStyle: {color: muted, fontFamily: 'system-ui, sans-serif'}};

export const windowMs = 10 * 60_000;
export const delayMs = 15_000;

export function number(value) {
    return Number.isFinite(value) ? value : null;
}

export function timestamp(value) {
    return typeof value === 'string' ? Date.parse(value) : NaN;
}

function fieldValue(field, values) {
    return field.read ? field.read(values) : values[field.key];
}

function timeAxis(times) {
    const finite = times.filter(Number.isFinite);
    const format = value => clock.format(value);
    const single = finite.length > 0 && finite.every(value => value === finite[0]);
    return {
        type: 'time',
        axisLabel: {color: muted, hideOverlap: true, formatter: format},
        axisPointer: {label: {formatter: ({value}) => format(value)}},
        ...(single ? {min: finite[0] - 5000, max: finite[0] + 5000} : {})
    };
}

function valueAxis(unit, options = {}) {
    return {type: 'value', name: unit, nameTextStyle: {color: muted}, axisLabel: {color: muted},
        splitLine: {lineStyle: {color: chartGrid}}, ...options};
}

function timeTooltip(formatValue) {
    return {...tooltip, trigger: 'axis', formatter: entries => {
        const time = clock.format(entries[0].value[0]);
        return [time, ...entries.map(item => item.seriesName + '  ' + formatValue(item.value[1]))].join('\n');
    }};
}

function formatValue(value, unit) {
    return Number.isFinite(value) ? decimal.format(value) + (unit ? ' ' + unit : '') : '—';
}

function timeOptions(chart, points) {
    const series = chart.fields.map(field => {
        let previous;
        const data = [];
        for (const {time, values} of points) {
            if (!Number.isFinite(time)) continue;
            if (previous !== undefined && (time - previous > delayMs || (chart.daily && day.format(time) !== day.format(previous)))) {
                data.push([previous + 1, null]);
            }
            data.push([time, number(fieldValue(field, values))]);
            previous = time;
        }
        return {
            name: field.label, type: 'line', data, connectNulls: false,
            symbol: 'circle', symbolSize: 5, showSymbol: points.length < 30,
            lineStyle: {width: 2, type: field.dashed ? 'dashed' : 'solid'},
            ...(chart.kind === 'area' ? {areaStyle: {opacity: .14}} : {}),
            ...(chart.kind === 'step' ? {step: 'end'} : {})
        };
    });
    const option = {
        grid, xAxis: timeAxis(points.map(point => point.time)),
        yAxis: valueAxis(chart.unit, {scale: chart.scale ?? false}),
        legend: {show: series.length > 1, type: 'scroll', top: 6, textStyle: {color: muted},
            pageTextStyle: {color: muted}},
        tooltip: timeTooltip(value => formatValue(value, chart.unit)), series
    };
    return {option, available: series.some(line => line.data.some(([, value]) => value !== null))};
}

function renderStateBar(params, api) {
    const [start, y] = api.coord([api.value(0), 0]);
    const [end] = api.coord([api.value(1), 0]);
    const shape = echarts.graphic.clipRectByRect(
        {x: start - (start === end ? 2.5 : 0), y: y - 15, width: Math.max(end - start, 5), height: 30},
        params.coordSys
    );
    return shape ? {type: 'rect', shape: {...shape, r: 3}, style: {fill: api.visual('color')}} : null;
}

function stateOptions(chart, points) {
    const field = chart.fields[0];
    const observations = points.map(({time, values}) => {
        const raw = fieldValue(field, values);
        const key = typeof raw === 'boolean' || typeof raw === 'string' ? String(raw) : null;
        return {time, key: key !== null && Object.hasOwn(chart.labels, key) ? key : null};
    });
    const segments = [];
    observations.forEach(({time, key}, index) => {
        if (key === null) return;
        const next = observations[index + 1];
        const end = next?.key != null && next.time - time <= delayMs ? next.time : time;
        const previous = segments.at(-1);
        if (previous?.key === key && previous.end === time) previous.end = end;
        else segments.push({key, start: time, end});
    });
    const times = observations.map(point => point.time);
    const series = Object.entries(chart.labels).map(([key, [label, color]]) => ({
        name: label, type: 'custom', renderItem: renderStateBar, itemStyle: {color},
        encode: {x: [0, 1]}, data: segments.filter(segment => segment.key === key).map(({start, end}) => [start, end])
    }));
    return {available: segments.length > 0, option: {
        grid: {...grid, top: '24%', bottom: '25%'},
        xAxis: {...timeAxis(times), ...(times.length > 1 ? {min: times[0] - 1000, max: times.at(-1) + 1000} : {})},
        yAxis: {type: 'value', min: -1, max: 1, show: false},
        legend: {top: 10, type: 'scroll', selectedMode: false, icon: 'roundRect', textStyle: {color: muted}},
        tooltip: {...tooltip, formatter: ({seriesName, value: [start, end]}) =>
            seriesName + '\n' + clock.format(start) + (start === end ? ' · 측정점' : ' – ' + clock.format(end)) + ' (KST)'},
        series
    }};
}

function barOptions(chart, latest) {
    const data = chart.fields.map((field, index) => ({
        value: number(fieldValue(field, latest)),
        itemStyle: {color: colors[index], borderRadius: 4}
    }));
    const option = {grid: {...grid, bottom: 36},
        xAxis: valueAxis(chart.unit, {nameLocation: 'middle', nameGap: 27}), yAxis: {type: 'category', inverse: true,
        axisLabel: {color: muted}, data: chart.fields.map(field => field.label)},
        tooltip: {...tooltip, valueFormatter: value => formatValue(value, chart.unit)},
        series: [{type: 'bar', data, barMaxWidth: 30}]};
    return {option, available: data.some(item => item.value !== null)};
}

function scatterOptions(chart, points) {
    const [x, y] = chart.fields;
    const data = points.map(point => [number(point.values[x.key]), number(point.values[y.key])])
        .filter(pair => pair.every(value => value !== null));
    const option = {
        grid: {...grid, bottom: 32, right: 28},
        xAxis: valueAxis(x.label + ' (' + x.unit + ')', {nameLocation: 'middle', nameGap: 29, scale: true}),
        yAxis: valueAxis(y.label + ' (' + y.unit + ')', {scale: true}),
        tooltip: {...tooltip, formatter: ({value}) => x.label + ' ' + formatValue(value[0], x.unit) + '\n'
            + y.label + ' ' + formatValue(value[1], y.unit)},
        series: [{type: 'scatter', data, symbolSize: 9}]
    };
    return {option, available: data.length > 0};
}

function gaugeOptions(chart, latest) {
    const value = number(latest[chart.fields[0].key]);
    const available = value !== null && value >= 0 && value <= 100;
    return {available, option: {series: [{
        type: 'gauge', min: 0, max: 100, splitNumber: 5, radius: '86%', center: ['50%', '53%'],
        progress: {show: true, width: 13, roundCap: true}, pointer: {show: false},
        axisLine: {roundCap: true, lineStyle: {width: 13, color: [[1, '#3c4560']]}},
        axisTick: {show: false}, splitLine: {length: 5, lineStyle: {color: '#74829f'}},
        axisLabel: {color: muted, distance: 16},
        detail: {color: '#f1f3ff', formatter: '{value}%', offsetCenter: [0, '18%']},
        data: available ? [{value}] : []
    }]}};
}

function eventOptions(points) {
    const recent = points.at(-1)?.time;
    const dates = [...new Set(points.map(point => timestamp(point.values.last_arc_detected_at)))]
        .filter(time => Number.isFinite(time) && time >= recent - windowMs && time <= recent)
        .sort((a, b) => a - b);
    const option = {grid, xAxis: timeAxis(dates), yAxis: {show: false, min: 0, max: 2},
        tooltip: {...tooltip, formatter: ({value}) => '아크 감지 · ' + clock.format(value[0]) + ' KST'},
        series: [{type: 'scatter', data: dates.map(time => [time, 1]), symbol: 'diamond', symbolSize: 15,
            itemStyle: {color: colors[2]}}]};
    return {option, available: dates.length > 0};
}

function intervalOptions(receptions) {
    const timestamps = [...new Set(receptions)].sort((a, b) => a - b);
    const data = timestamps.slice(1).map((time, index) => [time, (time - timestamps[index]) / 1000]);
    return {available: data.length > 0, option: {
        grid, xAxis: timeAxis(timestamps), yAxis: valueAxis('초'), tooltip: timeTooltip(value => formatValue(value, '초')),
        series: [{name: '수신 간격', type: 'bar', data, barMaxWidth: 22, itemStyle: {borderRadius: [4, 4, 0, 0]}}]
    }};
}

function quantile(sorted, ratio) {
    const position = (sorted.length - 1) * ratio;
    const lower = Math.floor(position);
    return sorted[lower] + (sorted[Math.ceil(position)] - sorted[lower]) * (position - lower);
}

function boxplotOptions(chart, points) {
    const groups = [[], [], []];
    for (const {values} of points) {
        const {pcs_active_power: actual, target_power: target} = values;
        if (!Number.isFinite(actual) || !Number.isFinite(target)) continue;
        groups[Math.sign(target) + 1].push(actual - target);
    }
    const categories = ['충전 목표', '목표 0 kW', '방전 목표'];
    const data = groups.flatMap((values, index) => {
        if (values.length < 5) return [];
        values.sort((a, b) => a - b);
        return [{value: [index, ...[0, .25, .5, .75, 1].map(ratio => quantile(values, ratio))], count: values.length}];
    });
    return {available: data.length > 0, empty: '같은 출력 방향에서 유효 표본 5개를 기다리는 중', option: {
        grid, xAxis: {type: 'category', data: categories, axisLabel: {color: muted}},
        yAxis: valueAxis(chart.unit),
        tooltip: {...tooltip, formatter: ({data: {value: [index, ...quantiles], count}}) =>
            [categories[index] + ' · ' + count + '건', ...['최소', '1사분위', '중앙값', '3사분위', '최대']
                .map((label, i) => label + '  ' + formatValue(quantiles[i], chart.unit))].join('\n')},
        series: [{type: 'boxplot', encode: {x: 0, y: [1, 2, 3, 4, 5]}, data, boxWidth: [12, 60],
            itemStyle: {color: '#9abfff45', borderColor: colors[0], borderWidth: 2}}]
    }};
}

function heatmapOptions(chart, points) {
    const bucketMs = 10_000;
    const buckets = new Map(points.map(point => [Math.floor(point.time / bucketMs) * bucketMs, point.values]));
    const start = buckets.keys().next().value;
    const end = Math.floor(points.at(-1)?.time / bucketMs) * bucketMs;
    const times = [];
    const cells = [];
    for (let time = start; time <= end; time += bucketMs) {
        const index = times.push(time) - 1;
        const values = buckets.get(time);
        if (!values) continue;
        chart.fields.forEach((field, row) => {
            const value = number(values[field.key]);
            if (value !== null) cells.push([index, row, value]);
        });
    }
    const temperatures = cells.map(cell => cell[2]);
    const min = Math.floor(Math.min(...temperatures));
    const max = Math.ceil(Math.max(...temperatures));
    const scaleMax = Math.max(min + 1, max);
    return {available: cells.length > 0, option: {
        grid: {...grid, top: 20, bottom: 55},
        xAxis: {type: 'category', data: times.map(time => clock.format(time)), axisLabel: {color: muted, hideOverlap: true}},
        yAxis: {type: 'category', data: chart.fields.map(field => field.label), axisLabel: {color: muted}},
        visualMap: {min: cells.length ? min : 0, max: cells.length ? scaleMax : 1, dimension: 2,
            orient: 'horizontal', left: 'center', bottom: 2, itemWidth: 10, itemHeight: 125, textStyle: {color: muted},
            text: [formatValue(scaleMax, chart.unit), formatValue(min, chart.unit)],
            inRange: {color: ['#415bb6', '#47c3ba', '#ffd381', '#f08383']},
            show: cells.length > 0},
        tooltip: {...tooltip, formatter: ({value: [column, row, value]}) =>
            clock.format(times[column]) + ' · ' + chart.fields[row].label + '  ' + formatValue(value, chart.unit)},
        series: [{type: 'heatmap', data: cells, itemStyle: {borderColor: '#232839', borderWidth: 1}}]
    }};
}

function pictorialOptions(chart, latest) {
    const data = chart.fields.map(field => {
        const value = number(fieldValue(field, latest));
        return {value: value !== null && value >= 0 ? value : null, itemStyle: {color: field.color}};
    });
    const max = Math.max(1, ...data.map(item => item.value ?? 0));
    return {available: data.some(item => item.value !== null), option: {
        grid: {...grid, top: 25, right: 85, bottom: 35},
        xAxis: valueAxis(chart.unit, {min: 0, max, nameLocation: 'middle', nameGap: 27,
            axisLabel: {color: muted, formatter: value => decimal.format(value)}}),
        yAxis: {type: 'category', inverse: true, data: chart.fields.map(field => field.label), axisLabel: {color: muted}},
        tooltip: {...tooltip, valueFormatter: value => formatValue(value, chart.unit)},
        series: [{type: 'pictorialBar', symbol: 'roundRect', symbolRepeat: true, symbolClip: true,
            symbolSize: [9, 25], symbolMargin: 2, symbolBoundingData: max, data,
            label: {show: true, position: 'right', color: '#eff3ff', formatter: ({value}) => formatValue(value, chart.unit)}}]
    }};
}

function donutOptions(chart, latest) {
    const readings = chart.fields.map(field => number(latest[field.key]));
    const complete = readings.every(value => value !== null && value >= 0);
    const available = complete && readings.some(value => value > 0);
    const data = available ? chart.fields.map((field, index) => ({name: field.label, value: readings[index]})) : [];
    return {available, empty: complete ? '오늘 수입량과 수출량이 모두 0 kWh입니다.' : undefined, option: {
        legend: {top: 7, textStyle: {color: muted}, selectedMode: false},
        tooltip: {...tooltip, formatter: ({name, value, percent}) =>
            name + '  ' + formatValue(value, chart.unit) + ' · ' + percent + '%'},
        series: [{type: 'pie', radius: ['40%', '65%'], center: ['50%', '55%'], data,
            stillShowZeroSum: false, label: {show: false},
            itemStyle: {borderWidth: 3, borderColor: '#212639', borderRadius: 6},
            emphasis: {label: {show: true, position: 'center', color: '#eff3ff',
                formatter: ({value}) => formatValue(value, chart.unit)}}}]
    }};
}

function sankeyOptions(flow) {
    if (!flow) return {available: false, option: {}, empty: '같은 측정 시각의 PCS·PV·METER·PLANT 값 대기 중'};
    const {time, pv, pcs, meter, load} = flow;
    const difference = pv + pcs + meter - load;
    // 네 전력을 각각 소수 첫째 자리로 반올림할 때 생길 수 있는 합계 차이는 최대 0.2 kW다.
    if (pv < 0 || load < 0 || Math.abs(difference) > .200001) {
        return {available: false, option: {}, empty: '전력 합계 확인 필요 · 차이 ' + formatValue(difference, 'kW')};
    }
    const junction = '발전소';
    const links = [
        {source: '태양광', target: junction, value: pv},
        pcs >= 0 ? {source: 'PCS 방전', target: junction, value: pcs} : {source: junction, target: 'PCS 충전', value: -pcs},
        meter >= 0 ? {source: '계통 수입', target: junction, value: meter} : {source: junction, target: '계통 수출', value: -meter},
        {source: junction, target: '부하', value: load}
    ].filter(link => link.value > 0);
    const nodes = [...new Set(links.flatMap(({source, target}) => [source, target]))];
    const nodeColors = {'태양광': colors[1], 'PCS 방전': colors[0], 'PCS 충전': colors[0],
        '계통 수입': colors[3], '계통 수출': colors[3], '발전소': '#9eaac5', '부하': colors[2]};
    return {available: links.length > 0, empty: '모든 순간 전력이 0 kW입니다.', option: {
        title: {text: clock.format(time) + ' KST', left: 'center', top: 4, textStyle: {color: muted, fontSize: 12}},
        tooltip: {...tooltip, formatter: ({dataType, data}) => dataType === 'edge'
            ? data.source + ' → ' + data.target + '\n' + formatValue(data.value, 'kW') : data.name},
        series: [{type: 'sankey', left: 12, top: 35, right: 80, bottom: 20, nodeWidth: 14, nodeGap: 14,
            draggable: false, emphasis: {focus: 'adjacency'},
            data: nodes.map(name => ({name, itemStyle: {color: nodeColors[name]}})), links,
            label: {color: '#eff3ff'}, lineStyle: {color: 'source', opacity: .65, curveness: .45}}]
    }};
}

function treemapOptions(points) {
    const statuses = [
        {name: '경보 없음', color: '#438b80'}, {name: '경보 유지', color: '#ad535f'},
        {name: '센서 장애', color: '#915e42'}, {name: '상태 불명', color: '#545e80'}
    ];
    const counts = statuses.map(() => 0);
    for (const {values} of points) {
        const {arc_sensor_health: sensor, arc_alarm_latched: alarm} = values;
        if (sensor === false) counts[2]++;
        else if (alarm === true) counts[1]++;
        else if (sensor === true && alarm === false) counts[0]++;
        else counts[3]++;
    }
    const data = statuses.flatMap(({name, color}, index) => counts[index] > 0
        ? [{name, value: counts[index], itemStyle: {color}}] : []);
    return {available: data.length > 0, option: {
        tooltip: {...tooltip, formatter: ({name, value}) => name + ' · ' + value + '건'},
        series: [{type: 'treemap', left: 4, right: 4, top: 18, bottom: 10, roam: false, nodeClick: false,
            breadcrumb: {show: false}, data, itemStyle: {gapWidth: 4, borderColor: '#22273a'},
            label: {color: '#fff', formatter: ({name, value}) => name + '\n' + value + '건'}}]
    }};
}

const builders = {
    bar: (chart, points, latest) => barOptions(chart, latest),
    gauge: (chart, points, latest) => gaugeOptions(chart, latest),
    scatter: scatterOptions,
    state: stateOptions,
    boxplot: boxplotOptions,
    heatmap: heatmapOptions,
    pictorialBar: (chart, points, latest) => pictorialOptions(chart, latest),
    donut: (chart, points, latest) => donutOptions(chart, latest),
    sankey: (chart, points, latest, receptions, flow) => sankeyOptions(flow),
    treemap: (chart, points) => treemapOptions(points),
    event: (chart, points) => eventOptions(points),
    interval: (chart, points, latest, receptions) => intervalOptions(receptions)
};

export function mountCharts(container, charts) {
    const resize = new ResizeObserver(entries => {
        for (const {target} of entries) echarts.getInstanceByDom(target)?.resize();
    });
    const panels = charts.map(chart => {
        const panel = document.createElement('article');
        panel.className = 'panel device-panel';
        panel.dataset.kind = chart.kind;
        // 제목과 설명은 장비별 고정 설정에서 가져온다. MQTT 원문은 아래 차트 데이터로만 전달한다.
        panel.innerHTML = '<header><h3></h3><span class="chart-kind"></span></header>'
            + '<p class="chart-note"></p><div class="chart-frame"><div class="chart" role="img"></div>'
            + '<p class="chart-empty" data-empty></p></div>';
        panel.querySelector('h3').textContent = chart.title;
        panel.querySelector('.chart-kind').textContent = labels[chart.kind];
        const note = panel.querySelector('.chart-note');
        const stateNote = chart.kind === 'state' ? '연속 관측된 상태는 색 구간으로 표시하며 수신 공백은 비워 둡니다.' : '';
        note.textContent = chart.note ?? (chart.daily ? 'KST 자정에 일일 누적값이 초기화됩니다.' : stateNote);
        note.hidden = !note.textContent;
        const target = panel.querySelector('.chart');
        target.setAttribute('aria-label', chart.title + ' ' + labels[chart.kind]);
        container.append(panel);
        const instance = echarts.init(target);
        resize.observe(target);
        return {chart, instance, hint: panel.querySelector('[data-empty]')};
    });

    return (points, latest, receptions, flow) => {
        for (const {chart, instance, hint} of panels) {
            const {option, available, empty} = (builders[chart.kind] ?? timeOptions)(chart, points, latest ?? {}, receptions, flow);
            instance.setOption({...base, ...option}, {notMerge: true});
            hint.hidden = available;
            if (!available) hint.textContent = empty ?? (chart.kind === 'event' && points.length
                ? '관측 범위 내 아크 감지 기록 없음'
                : latest ? '이 그래프에 필요한 측정값 대기 중' : '장비 데이터 수신 대기 중');
        }
    };
}
