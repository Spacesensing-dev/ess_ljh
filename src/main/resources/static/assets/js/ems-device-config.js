const metric = (key, label, unit) => ({key, label, unit});
const series = (key, label, read) => ({key, label, read});
const state = (title, key, labels, read) => ({
    title, kind: 'state', fields: [series(key, title, read)], labels
});
const dcPower = series('dc_power', '직류 입력', values => {
    const {pv_voltage: voltage, pv_current: current} = values;
    return Number.isFinite(voltage) && Number.isFinite(current) ? voltage * current / 1000 : null;
});
const pvOutput = series('pv_active_power', '교류 출력');
const cellTemperatures = [series('min_cell_temp', '최저'), series('avg_cell_temp', '평균'), series('max_cell_temp', '최고')];
const exchangedEnergy = [series('daily_import_energy', '수입량'), series('daily_export_energy', '수출량')];

export const devices = {
    pcs: {
        name: '전력 변환 장치',
        readings: [metric('pcs_active_power', '실측 출력', 'kW'), metric('target_power', '목표 출력', 'kW'),
            metric('pcs_voltage', '교류 전압', 'V'), metric('pcs_current', '교류 전류', 'A')],
        charts: [
            {title: '실측·목표 출력', kind: 'line', unit: 'kW', note: '양수는 방전, 음수는 충전입니다.',
                fields: [series('pcs_active_power', '실측'), {...series('target_power', '목표'), dashed: true}]},
            {title: '일일 충·방전량', kind: 'bar', unit: 'kWh',
                fields: [series('daily_charge_energy', '충전량'), series('daily_discharge_energy', '방전량')]},
            {title: '내부 온도 추이', kind: 'area', unit: '°C', fields: [series('pcs_inverter_temp', '내부 온도')]},
            state('운전 상태 이력', 'pcs_run_state', {
                STOPPED: ['정지', '#8a96b4'], STANDBY: ['대기', '#f6be7c'],
                RUNNING: ['운전', '#79dfc6'], FAULT: ['고장', '#f694a3']
            }),
            {title: '목표 대비 실측 출력', kind: 'scatter', fields: [
                metric('target_power', '목표', 'kW'), metric('pcs_active_power', '실측', 'kW')]},
            {title: '목표 대비 출력 오차 분포', kind: 'boxplot', unit: 'kW',
                note: '실측 − 목표. 목표 출력의 방향별로 표본이 5개 이상이면 최소·사분위·최댓값을 표시합니다.'}
        ]
    },
    bms: {
        name: '배터리 관리 장치',
        readings: [metric('soc', '충전율', '%'), metric('soh', '건강 상태', '%'),
            metric('bms_voltage', '팩 전압', 'V'), metric('bms_current', '팩 전류', 'A')],
        charts: [
            {title: '배터리 충전율', kind: 'gauge', fields: [metric('soc', 'SOC', '%')]},
            {title: '셀 전압 추이', kind: 'line', unit: 'V', scale: true,
                fields: [series('min_cell_voltage', '최저'), series('avg_cell_voltage', '평균'), series('max_cell_voltage', '최고')]},
            {title: '충·방전 허용 전력', kind: 'bar', unit: 'kW',
                fields: [series('charge_power_limit', '충전 한도'), series('discharge_power_limit', '방전 한도')]},
            {title: '셀 온도 추이', kind: 'line', unit: '°C', scale: true, fields: cellTemperatures},
            {title: '셀 온도 분포', kind: 'heatmap', unit: '°C', fields: cellTemperatures,
                note: '10초 구간마다 마지막으로 관측한 최저·평균·최고 온도를 색으로 표시합니다.'}
        ]
    },
    pv: {
        name: '태양광 인버터',
        readings: [metric('pv_active_power', '교류 발전 출력', 'kW'), metric('pv_voltage', '직류 전압', 'V'),
            metric('pv_current', '직류 전류', 'A'), metric('daily_energy', '일일 발전량', 'kWh')],
        charts: [
            {title: '직류 입력·교류 출력 추이', kind: 'area', unit: 'kW',
                note: '직류 입력은 직류 전압 × 전류 ÷ 1,000으로 계산합니다.',
                fields: [pvOutput, dcPower]},
            {title: '일일 누적 발전량', kind: 'step', unit: 'kWh', daily: true, fields: [series('daily_energy', '발전량')]},
            {title: '직류 전압과 전류', kind: 'scatter', fields: [
                metric('pv_voltage', '직류 전압', 'V'), metric('pv_current', '직류 전류', 'A')]},
            {title: '인버터 온도 추이', kind: 'line', unit: '°C', scale: true, fields: [series('pv_inverter_temp', '인버터 온도')]},
            {title: '현재 직류 입력·교류 출력 비교', kind: 'pictorialBar', unit: 'kW',
                fields: [{...dcPower, color: '#79dfc6'}, {...pvOutput, color: '#9abfff'}],
                note: '동일 측정 시각의 전력을 비교합니다. 직류 입력은 전압 × 전류 ÷ 1,000입니다.'}
        ]
    },
    meter: {
        name: '계통 계측기',
        readings: [metric('meter_active_power', '계통 유효전력', 'kW'), metric('meter_voltage', '계통 전압', 'V'),
            metric('meter_current', '계통 전류', 'A'), metric('frequency', '계통 주파수', 'Hz')],
        charts: [
            {title: '계통 수입·수출 전력', kind: 'area', unit: 'kW', note: '양수는 수입, 음수는 수출입니다.',
                fields: [series('meter_active_power', '유효전력')]},
            {title: '계통 주파수', kind: 'line', unit: 'Hz', scale: true, fields: [series('frequency', '주파수')]},
            {title: '일일 수입·수출 전력량', kind: 'bar', unit: 'kWh', fields: exchangedEnergy},
            {title: '전압·전류 고조파 왜율', kind: 'line', unit: '%',
                fields: [series('voltage_thd', '전압 THD'), series('current_thd', '전류 THD')]},
            {title: '일일 계통 전력량 비중', kind: 'donut', unit: 'kWh', fields: exchangedEnergy,
                note: '수입량과 수출량의 합계에서 각각의 비중을 표시합니다.'}
        ]
    },
    plant: {
        name: '발전소 운영',
        readings: [metric('load_power', '부하 전력', 'kW'), metric('daily_load_energy', '일일 부하 사용량', 'kWh')],
        charts: [
            {title: '발전소 부하 추이', kind: 'area', unit: 'kW', fields: [series('load_power', '부하 전력')]},
            {title: '일일 누적 부하 사용량', kind: 'step', unit: 'kWh', daily: true, fields: [series('daily_load_energy', '부하 사용량')]},
            state('EMS 운전 모드 이력', 'ems_mode', {MANUAL: ['수동', '#f6be7c'], AUTO: ['자동', '#79dfc6']}),
            state('계통 연결 상태 이력', 'grid_connection_state', {
                ISLANDED: ['독립 운전', '#c7adff'], GRID_CONNECTED: ['계통 연결', '#79dfc6']
            }),
            {title: '발전소 전력 흐름', kind: 'sankey', unit: 'kW',
                note: 'PCS·PV·METER·PLANT의 동일 측정 시각 데이터로 공급과 사용 방향을 표시합니다.'}
        ]
    },
    edge: {
        name: '아크 감시 장치',
        readings: [],
        charts: [
            state('아크 센서 상태 이력', 'arc_sensor_health', {false: ['센서 장애', '#f694a3'], true: ['센서 정상', '#79dfc6']},
                values => typeof values.arc_sensor_health === 'boolean' ? values.arc_sensor_health : null),
            {...state('아크 경보 상태 이력', 'arc_alarm_latched',
                {false: ['경보 없음', '#79dfc6'], true: ['경보 유지', '#f694a3'], unavailable: ['판정 불가', '#a5afc8']}, values => {
                    const alarm = values.arc_alarm_latched;
                    if (alarm === true) return true;
                    if (values.arc_sensor_health === false) return 'unavailable';
                    return values.arc_sensor_health === true && alarm === false ? false : null;
                }), note: '경보 유지는 현재 아크가 지속된다는 뜻과 구분됩니다.'},
            {title: '관측된 아크 감지 시각', kind: 'event', note: '같은 마지막 감지 시각은 한 점으로 표시합니다.'},
            {title: '메시지 수신 간격', kind: 'interval', unit: '초', note: '이 탭에 관측된 연속 메시지의 서버 수신 시각 차이입니다.'},
            {title: '센서·경보 상태 분포', kind: 'treemap',
                note: '수신 시간 비율이 아닌, 이 탭에서 관측한 측정값의 상태별 건수입니다.'}
        ]
    }
};

// 기존 사내 MQTT 명세의 필드와 단위를 사용하는 표시용 시뮬레이션이다.
export function examplePoints(device) {
    const start = Date.parse('2026-11-20T09:00:00+09:00');
    return Array.from({length: 14}, (_, index) => {
        const time = start + index * 5000 + (index > 7 ? 20000 : 0);
        const output = index < 5 ? -18 + index : 40 + index;
        const load = 60 + index * 2;
        const pv = 22 + index / 3 + (index === 13 ? 9 : 0);
        const reading = {
            pcs: {pcs_active_power: output, target_power: index < 5 ? -18 : 50, pcs_voltage: 400, pcs_current: 71,
                pcs_inverter_temp: 37 + index / 4, daily_charge_energy: 35, daily_discharge_energy: 125 + index / 10,
                pcs_run_state: index === 4 ? 'STANDBY' : 'RUNNING'},
            bms: {soc: 76.5 - index / 8, soh: 96, bms_voltage: 500, bms_current: output * 2.1,
                min_cell_voltage: 3.30 - index / 1000, avg_cell_voltage: 3.32, max_cell_voltage: 3.34 + index / 2000,
                min_cell_temp: 25, avg_cell_temp: 27 + index / 10, max_cell_temp: 29 + index / 8,
                charge_power_limit: 45, discharge_power_limit: 70},
            pv: {pv_active_power: pv, pv_voltage: 620 + index * 4, pv_current: 37 + index / 4 + (index === 13 ? 14 : 0),
                daily_energy: 135 + index / 25, pv_inverter_temp: 34 + index / 5},
            meter: {meter_active_power: load - pv - output, meter_voltage: 400, meter_current: 11.6,
                frequency: 60 + Math.sin(index) / 10, daily_import_energy: 30, daily_export_energy: 12,
                voltage_thd: index === 4 ? null : 1.8 + Math.sin(index) / 3, current_thd: 2.1 + Math.cos(index) / 3},
            plant: {load_power: load, daily_load_energy: 400 + index / 10,
                ems_mode: index < 9 ? 'AUTO' : 'MANUAL', grid_connection_state: index < 10 ? 'GRID_CONNECTED' : 'ISLANDED'},
            edge: {arc_sensor_health: index !== 9, arc_alarm_latched: index >= 4 && index <= 7,
                last_arc_detected_at: index >= 4 ? new Date(start + 18000).toISOString() : null}
        }[device];
        return {time, received: time + 200 + index % 3 * 120, values: reading};
    });
}

export function examplePowerFlow() {
    const [pv, pcs, meter, plant] = ['pv', 'pcs', 'meter', 'plant'].map(device => examplePoints(device).at(-1));
    return {time: plant.time, pv: pv.values.pv_active_power, pcs: pcs.values.pcs_active_power,
        meter: meter.values.meter_active_power, load: plant.values.load_power};
}
