export function inspect(spec, data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('JSON 객체를 입력하세요. data 래퍼는 사용하지 않습니다.');
    return [...new Set([...spec.fields.map(f => f.key), ...Object.keys(data)])].map(key => {
        const field = spec.fields.find(f => f.key === key);
        const value = data[key];
        let status = '형식 일치';
        if (!field) status = '규격 외 필드';
        else if (!Object.hasOwn(data, key)) status = '누락';
        else if (value === null || typeof value !== typeof spec.sample[key]) status = '자료형 불일치';
        else if (['fault_status','warn_status'].includes(key) && !/^[01]{32}$/.test(value)) status = '32자리 비트 문자열 필요';
        else if (['soc','soh','battery_capacity_rate'].includes(key) && (value < 0 || value > 100)) status = '0~100 범위 초과';
        else if (['pd_status','arc_status','insulation_status','measured_val','warn_val','trip_val'].includes(key) && (!Number.isInteger(value) || value < 0 || value > 3)) status = '정수 0~3 필요';
        else if (key === 'charge_state' && !['CHARGE','DISCHARGE','IDLE'].includes(value)) status = '정의되지 않은 충방전 상태';
        else if (key.endsWith('_at') && value !== '' && (!/^\d{4}-\d{2}-\d{2}T/.test(value) || Number.isNaN(Date.parse(value)))) status = '측정/발생 시각 형식 확인';
        return {key, label: field?.label || '추가 항목', rule: field?.rule || '', value, status};
    });
}
