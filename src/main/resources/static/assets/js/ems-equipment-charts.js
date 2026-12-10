const colors = ['#aa9aff', '#73d7bd', '#ecc18e', '#89b7f8'];
const labelColor = '#c8d0e4';
const gridColor = 'rgba(186,198,240,.15)';
const kstDay = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Seoul'});
const format = new Intl.NumberFormat('ko-KR', {maximumFractionDigits:6});

function value(rows, topic, field) {
    const n = rows.get(topic)?.values[field];
    return Number.isFinite(n) ? n : null;
}

// 일일 누적값은 한국 시간 자정에 초기화된다. 서로 다른 날짜의 값을 함께 그리지 않는다.
function daily(rows, topic, field) {
    const reference = rows.get('PLANT')?.time;
    const time = rows.get(topic)?.time;
    if (!Number.isFinite(reference) || !Number.isFinite(time) || kstDay.format(reference) !== kstDay.format(time)) return null;
    const n = value(rows, topic, field);
    return n !== null && n >= 0 ? n : null;
}

const panels = [
    {title:'PCS · 충방전 출력', type:'bar', unit:'kW', labels:['실제 출력','목표 출력'],
        note:'양수는 방전, 음수는 충전입니다.',
        read:rows => ['pcs_active_power','target_power'].map(k => value(rows,'PCS',k))},
    {title:'PV · 인버터 전력', type:'bar', unit:'kW', labels:['직류 입력','교류 출력'],
        note:'직류 입력은 입력 전압 × 전류 ÷ 1,000으로 계산합니다.',
        read:rows => {
            const v = value(rows,'PV','pv_voltage'), a = value(rows,'PV','pv_current');
            return [v === null || a === null ? null : v*a/1000, value(rows,'PV','pv_active_power')];
        }},
    {title:'BMS · 배터리 충전율', type:'doughnut', unit:'%', labels:['현재 충전율','미충전 비율'],
        read:rows => {
            const soc = value(rows,'BMS','soc');
            return soc !== null && soc >= 0 && soc <= 100 ? [soc,100-soc] : [null,null];
        }},
    {title:'BMS · 셀 전압', type:'radar', unit:'V', labels:['최저','평균','최고'],
        read:rows => ['min_cell_voltage','avg_cell_voltage','max_cell_voltage'].map(k => value(rows,'BMS',k))},
    {title:'PLANT · 일일 전력량', type:'polarArea', unit:'kWh', labels:['부하 사용량','태양광 발전량','계통 수입량','계통 수출량'],
        note:'발전소 측정일 기준으로 부하·발전·계통의 누적 계량값을 비교합니다.',
        read:rows => [daily(rows,'PLANT','daily_load_energy'),daily(rows,'PV','daily_energy'),
            daily(rows,'METER','daily_import_energy'),daily(rows,'METER','daily_export_energy')]}
];

export function createEquipmentCharts(container) {
    const views = panels.map(panel => {
        const section = document.createElement('article');
        section.className = 'panel';
        const title = document.createElement('h3');
        title.textContent = panel.title;
        section.append(title);
        if (panel.note) {
            const note = document.createElement('p');
            note.textContent = panel.note;
            section.append(note);
        }
        const area = document.createElement('div');
        area.className = 'equipment-canvas';
        const canvas = document.createElement('canvas');
        canvas.setAttribute('role','img');
        canvas.setAttribute('aria-label',panel.title);
        area.append(canvas);
        const list = document.createElement('dl');
        const readings = panel.labels.map((label,i) => {
            const row = document.createElement('div');
            const name = document.createElement('dt');
            name.textContent = label;
            if (panel.type !== 'radar') name.style.borderInlineStart = '4px solid '+colors[i];
            name.style.paddingInlineStart = '6px';
            const output = document.createElement('dd');
            row.append(name,output);
            list.append(row);
            return output;
        });
        section.append(area,list);
        container.append(section);
        const radar = panel.type === 'radar';
        const scales = panel.type === 'bar' ? {
            x:{ticks:{color:labelColor},grid:{display:false}},
            y:{beginAtZero:true,ticks:{color:labelColor},grid:{color:gridColor},title:{display:true,text:panel.unit,color:labelColor}}
        } : radar || panel.type === 'polarArea' ? {
            r:{beginAtZero:true,ticks:{color:labelColor,backdropColor:'#232839'},pointLabels:{color:labelColor},
                grid:{color:gridColor},angleLines:{color:gridColor}}
        } : {};
        const chart = new Chart(canvas,{type:panel.type,data:{labels:panel.labels,datasets:[{
            label:panel.title,data:[],backgroundColor:radar ? '#aa9aff45' : colors,
            borderColor:'#252a3a',borderWidth:2,
            ...(panel.type === 'bar' ? {borderRadius:5,maxBarThickness:52} : {}),
            ...(radar ? {borderColor:colors[0],pointBackgroundColor:colors[0]} : {})
        }]}, options:{responsive:true,maintainAspectRatio:false,animation:false,scales,
            plugins:{legend:{display:false},tooltip:{callbacks:{
                label:item => item.label+' · '+format.format(item.raw)+' '+panel.unit
            }}}}});
        return {panel,chart,readings};
    });
    return rows => {
        for (const {panel,chart,readings} of views) {
            const values = panel.read(rows);
            const dataset = chart.data.datasets[0];
            if (values.every((v,i) => v === dataset.data[i])) continue;
            dataset.data = values;
            values.forEach((v,i) => {readings[i].textContent = v === null ? '—' : format.format(v)+' '+panel.unit;});
            chart.update('none');
        }
    };
}
