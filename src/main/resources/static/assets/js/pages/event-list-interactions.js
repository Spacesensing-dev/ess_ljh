(function () {
    var pageConfigs = {
        all: {caption: '알람 목록', pageSize: 8, columns: 10, pageLabel: '알람 목록', keywordName: 'eventSearch'},
        bms: {caption: 'BMS 알람 목록', pageSize: 10, columns: 12, pageLabel: 'BMS 알람 목록', keywordName: 'bmsEventSearch'},
        pcs: {caption: 'PCS 알람 목록', pageSize: 9, columns: 12, pageLabel: 'PCS 알람 목록', keywordName: 'pcsEventSearch'}
    };

    function pad(value) { return String(value).padStart(2, '0'); }

    function buildAllEvents() {
        var templates = [
            ['PCS 과전류 장애', 'PCS', '장애'], ['BMS 셀 전압 편차 경고', 'BMS', '경고'],
            ['인버터 통신 오류', '인버터', '장애'], ['모듈 온도 상승 경고', '환경 모듈', '경고'],
            ['정기 점검 알림', 'PCS', '정보'], ['배터리 온도 상승 경고', 'BMS', '경고'],
            ['ESS 충전 제한 알림', 'ESS', '정보'], ['인버터 DC 과전압', '인버터', '장애'],
            ['BMS 랙 통신 지연', 'BMS', '경고'], ['PCS 냉각팬 점검 완료', 'PCS', '정보'],
            ['환경 센서 통신 복구', '환경 모듈', '정보'], ['ESS 절연저항 장애', 'ESS', '장애']
        ];
        var plants = ['Plant A', 'Plant B', 'Plant C', 'Plant D'];
        var assignees = ['김영수', '이현주', '박민수', '최지훈', '정다윤', '김태우'];
        return Array.from({length: 24}, function (_, index) {
            var template = templates[index % templates.length];
            var typeCode = {'BMS': 'BMS', 'PCS': 'PCS', '인버터': 'INV', 'ESS': 'ESS', '환경 모듈': 'ENV'}[template[1]];
            var status = index % 5 === 4 ? '해결 완료' : (index % 3 === 0 ? '조치 중' : (index % 3 === 1 ? '미조치' : '활성'));
            var day = 27 - Math.floor(index / 8);
            return {
                date: '2026-05-' + pad(day), time: '05-' + pad(day) + ' ' + pad(11 - Math.floor((index % 8) / 4)) + ':' + pad(58 - (index * 7) % 55) + ':' + pad(11 + (index * 13) % 48),
                severity: template[2], name: template[0], plant: plants[index % plants.length], type: template[1],
                equipmentId: typeCode + '-' + String.fromCharCode(65 + index % 4) + '-' + pad(index % 6 + 1),
                status: status, assignee: assignees[index % assignees.length]
            };
        });
    }

    function buildBmsEvents() {
        var names = ['배터리 과전압', '모듈 온도 과열', '셀 전압 불균형', '랙 통신 지연', 'BMS 펌웨어 업데이트', '셀 저전압 경고', '랙 절연저항 이상', 'SOC 보정 완료', '셀 온도 센서 편차'];
        var severities = ['장애', '경고', '경고', '정보', '정보', '경고', '장애', '정보', '경고'];
        var assignees = ['김태우', '이현준', '박민수', '정지훈', '이영호', '정다윤'];
        return Array.from({length: 18}, function (_, index) {
            var rackNumber = index % 4 + 1;
            var moduleNumber = index % 6 + 1;
            var status = index % 5 === 4 ? '해결 완료' : (index % 3 === 0 ? '진행 중' : (index % 3 === 1 ? '미조치' : '모니터링'));
            return {
                time: '05-27 ' + pad(10 - Math.floor(index / 6)) + ':' + pad(56 - (index * 5) % 50) + ':' + pad(12 + (index * 11) % 47),
                severity: severities[index % names.length], name: names[index % names.length], plant: 'Plant ' + String.fromCharCode(65 + index % 4),
                rackFilter: 'Rack-' + pad(rackNumber), rack: 'R-' + pad(rackNumber) + '/M-' + pad(moduleNumber),
                cell: index % 3 === 0 ? '-' : 'Cell ' + pad(index % 24 + 1), voltage: index % 4 === 0 ? '-' : (3.12 + (index % 10) * 0.09).toFixed(2) + ' V',
                temperature: index % 4 === 0 ? '-' : (28.4 + (index % 8) * 2.1).toFixed(1) + '°C', soc: index % 4 === 0 ? '-' : (42 + (index * 7) % 55).toFixed(1) + '%',
                status: status, assignee: assignees[index % assignees.length]
            };
        });
    }

    function buildPcsEvents() {
        var names = ['PCS 과온 경고', '단독 운전 방지 알람', 'PCS 하드웨어 폴트', '운전 모드 변경 알람', 'PCS 통신 두절', 'DC 링크 저전압', '대기 모드 전환', '냉각팬 회전수 저하', '계통 주파수 편차'];
        var severities = ['경고', '경고', '장애', '정보', '장애', '경고', '정보', '경고', '정보'];
        var units = ['PCS-A-01', 'PCS-A-02', 'PCS-B-01', 'PCS-B-02', 'PCS-C-01'];
        var assignees = ['김지훈', '이현주', '최민호', '박진우', '정다윤'];
        return Array.from({length: 18}, function (_, index) {
            var status = index % 5 === 4 ? '해결 완료' : (index % 3 === 0 ? '발생' : (index % 3 === 1 ? '조치 중' : '모니터링'));
            var hasValue = severities[index % names.length] !== '장애';
            return {
                time: '05-27 ' + pad(10 - Math.floor(index / 6)) + ':' + pad(57 - (index * 6) % 52) + ':' + pad(10 + (index * 9) % 49),
                severity: severities[index % names.length], name: names[index % names.length], plant: 'Plant ' + String.fromCharCode(65 + index % 3),
                unit: units[index % units.length], acVoltage: hasValue ? 377 + index % 6 + ' V' : '-', dcVoltage: hasValue ? 698 + (index * 7) % 31 + ' V' : '-',
                output: hasValue ? 18 + (index * 5) % 43 + ' kW' : '-', status: status, assignee: assignees[index % assignees.length]
            };
        });
    }

    var datasets = {all: buildAllEvents(), bms: buildBmsEvents(), pcs: buildPcsEvents()};
    var activeEventRoot = null;

    function escapeHtml(value) {
        return String(value).replace(/[&<>"]/g, function (character) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[character]; });
    }

    function severityBadge(severity) {
        var tone = severity === '장애' ? 'border-rose-200 bg-rose-50 text-rose-700' : (severity === '경고' ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-blue-200 bg-blue-50 text-blue-700');
        return '<span class="inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ' + tone + '">' + severity + '</span>';
    }

    function actionBadge(status) {
        var completed = status === '해결 완료';
        var urgent = status === '미조치';
        var tone = completed ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : (urgent ? 'border-slate-200 text-slate-500' : 'border-brand/30 bg-brand/5 text-brand');
        return '<span class="rounded-md border px-2 py-1 text-[10px] font-bold ' + tone + '">' + escapeHtml(status) + '</span>';
    }

    function detailPlaceholder(name) {
        return '<button class="rounded-lg p-1.5 text-slate-400 transition hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40" type="button" data-table-action="detail" data-drawer-target="tableActionDrawer" aria-haspopup="dialog" aria-expanded="false" aria-controls="tableActionDrawer" aria-label="' + escapeHtml(name) + ' 상세 보기"><i class="fa-solid fa-eye" aria-hidden="true"></i></button>';
    }

    function renderRow(page, record) {
        if (page === 'all') {
            return '<tr><td class="px-3 py-3 font-mono text-slate-500">' + record.time + '</td><td>' + severityBadge(record.severity) + '</td><td class="font-semibold">' + escapeHtml(record.name) + '</td><td>' + record.plant + '</td><td>' + record.type + '</td><td class="font-mono">' + record.equipmentId + '</td><td>' + record.status + '</td><td>' + record.assignee + '</td><td>' + actionBadge(record.status) + '</td><td>' + detailPlaceholder(record.name) + '</td></tr>';
        }
        if (page === 'bms') {
            return '<tr><td class="px-3 py-3 font-mono text-slate-500">' + record.time + '</td><td>' + severityBadge(record.severity) + '</td><td class="font-semibold">' + escapeHtml(record.name) + '</td><td>' + record.plant + '</td><td class="font-mono">' + record.rack + '</td><td class="font-mono">' + record.cell + '</td><td>' + record.voltage + '</td><td>' + record.temperature + '</td><td>' + record.soc + '</td><td>' + actionBadge(record.status) + '</td><td>' + record.assignee + '</td><td>' + detailPlaceholder(record.name) + '</td></tr>';
        }
        return '<tr><td class="px-3 py-3 font-mono text-slate-500">' + record.time + '</td><td>' + severityBadge(record.severity) + '</td><td class="font-semibold">' + escapeHtml(record.name) + '</td><td>' + record.plant + '</td><td class="font-mono">' + record.unit + '</td><td>' + record.acVoltage + '</td><td>' + record.dcVoltage + '</td><td>' + record.output + '</td><td>' + record.status + '</td><td>' + record.assignee + '</td><td>' + actionBadge(record.status) + '</td><td>' + detailPlaceholder(record.name) + '</td></tr>';
    }

    function findTable(root, captionText) {
        return Array.from(root.querySelectorAll('table')).find(function (table) {
            var caption = table.querySelector('caption');
            return caption && caption.textContent.trim() === captionText;
        });
    }

    function updateMetrics(root, records) {
        var values = {
            '전체 알람': records.length, '전체 BMS 알람': records.length, '전체 PCS 알람': records.length,
            '장애': records.filter(function (record) { return record.severity === '장애'; }).length,
            '경고': records.filter(function (record) { return record.severity === '경고'; }).length,
            '정보': records.filter(function (record) { return record.severity === '정보'; }).length,
            '해결 완료': records.filter(function (record) { return record.status === '해결 완료'; }).length
        };
        root.querySelectorAll('[data-event-metrics] article').forEach(function (card) {
            var paragraphs = card.querySelectorAll('p');
            var label = paragraphs[0];
            var value = paragraphs[1] ? paragraphs[1].querySelector('span:first-child') : null;
            var detail = paragraphs[2];
            if (!label || !value || values[label.textContent.trim()] === undefined) return;
            value.textContent = values[label.textContent.trim()];
            if (detail) detail.textContent = '현재 필터 결과 기준';
        });
    }

    function readFilters(root, state, includeKeyword) {
        function selected(name, fallback) {
            var field = root.querySelector('[name="' + name + '"]');
            return field ? field.value : fallback;
        }
        if (state.pageType === 'all') {
            state.plant = selected('eventPlant', '전체 발전소');
            state.type = selected('eventEquipment', '전체 설비');
            state.status = selected('eventStatus', '전체 상태');
        } else if (state.pageType === 'bms') {
            state.rack = selected('bmsRack', '전체 랙/모듈');
        } else {
            state.unit = selected('pcsUnit', '전체 PCS');
            state.status = selected('pcsEventStatus', '전체 상태');
        }
        if (includeKeyword) {
            var input = root.querySelector('[name="' + pageConfigs[state.pageType].keywordName + '"]');
            state.keyword = input ? input.value.trim().toLocaleLowerCase('ko-KR') : '';
        }
    }

    function filterRecords(state) {
        return datasets[state.pageType].filter(function (record) {
            if (state.pageType === 'all' && (record.date < state.dateStart || record.date > state.dateEnd)) return false;
            if (state.severity === '해결 완료' && record.status !== '해결 완료') return false;
            if (state.severity !== '전체' && state.severity !== '해결 완료' && record.severity !== state.severity) return false;
            if (state.pageType === 'all') {
                if (state.plant !== '전체 발전소' && record.plant !== state.plant) return false;
                if (state.type !== '전체 설비' && record.type !== state.type) return false;
                if (state.status !== '전체 상태' && record.status !== state.status) return false;
            } else if (state.pageType === 'bms') {
                if (state.rack !== '전체 랙/모듈' && record.rackFilter !== state.rack) return false;
            } else {
                if (state.unit !== '전체 PCS' && record.unit !== state.unit) return false;
                if (state.status !== '전체 상태' && record.status !== state.status) return false;
            }
            if (!state.keyword) return true;
            return Object.keys(record).some(function (key) { return String(record[key]).toLocaleLowerCase('ko-KR').includes(state.keyword); });
        });
    }

    function renderSeverity(root, state) {
        var removableTones = ['text-slate-600', 'text-rose-600', 'text-amber-600', 'text-orange-600', 'text-blue-600', 'text-emerald-600', 'hover:bg-slate-100', 'hover:bg-rose-50', 'hover:bg-amber-50', 'hover:bg-orange-50', 'hover:bg-blue-50', 'hover:bg-emerald-50'];
        var tones = {
            '전체': ['text-slate-600', 'hover:bg-slate-100'], '장애': ['text-rose-600', 'hover:bg-rose-50'],
            '경고': ['text-amber-600', 'hover:bg-amber-50'], '정보': ['text-blue-600', 'hover:bg-blue-50'],
            '해결 완료': ['text-emerald-600', 'hover:bg-emerald-50']
        };
        root.querySelectorAll('[data-event-severity]').forEach(function (button) {
            var selected = button.dataset.eventSeverity === state.severity;
            button.classList.remove.apply(button.classList, removableTones);
            button.setAttribute('aria-pressed', String(selected));
            button.classList.toggle('bg-brand', selected);
            button.classList.toggle('text-white', selected);
            button.classList.toggle('font-bold', selected);
            button.classList.toggle('font-semibold', !selected);
            if (!selected) button.classList.add.apply(button.classList, tones[button.dataset.eventSeverity]);
        });
    }

    function renderPagination(root, state, total, totalPages) {
        var config = pageConfigs[state.pageType];
        var start = total === 0 ? 0 : (state.page - 1) * config.pageSize + 1;
        var end = Math.min(state.page * config.pageSize, total);
        var pages = Array.from({length: totalPages}, function (_, index) {
            var page = index + 1;
            var current = page === state.page;
            return '<button class="grid size-8 place-items-center rounded-lg ' + (current ? 'bg-brand font-bold text-white' : 'hover:bg-slate-100') + ' focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40" type="button" data-event-page-number="' + page + '"' + (current ? ' aria-current="page"' : '') + ' aria-label="' + page + '페이지">' + page + '</button>';
        }).join('');
        var disabledPrevious = state.page === 1;
        var disabledNext = state.page === totalPages;
        var pagination = root.querySelector('[data-event-pagination]');
        pagination.innerHTML = '<span>전체 ' + total + '건 · ' + start + '–' + end + ' 표시</span><nav class="flex items-center gap-1" aria-label="' + config.pageLabel + ' 페이지"><button class="grid size-8 place-items-center rounded-lg border border-slate-200 disabled:text-slate-300" type="button" data-event-page-action="previous" aria-label="이전 페이지"' + (disabledPrevious ? ' disabled' : '') + '><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>' + pages + '<button class="grid size-8 place-items-center rounded-lg border border-slate-200 disabled:text-slate-300" type="button" data-event-page-action="next" aria-label="다음 페이지"' + (disabledNext ? ' disabled' : '') + '><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button></nav><span>' + config.pageSize + '개 / 페이지</span>';
    }

    function render(root) {
        var state = root._eventListState;
        var config = pageConfigs[state.pageType];
        var records = filterRecords(state);
        var totalPages = Math.max(1, Math.ceil(records.length / config.pageSize));
        state.page = Math.min(state.page, totalPages);
        var start = (state.page - 1) * config.pageSize;
        var pageRecords = records.slice(start, start + config.pageSize);
        var table = findTable(root, config.caption);
        if (!table) return;
        var body = table.querySelector('tbody');
        body.innerHTML = pageRecords.length
            ? pageRecords.map(function (record) { return renderRow(state.pageType, record); }).join('')
                + Array.from({length: config.pageSize - pageRecords.length}, function () {
                    return '<tr aria-hidden="true" data-pagination-spacer><td colspan="' + config.columns + '">&nbsp;</td></tr>';
                }).join('')
            : '<tr><td class="px-4 py-12 text-center text-slate-500" colspan="' + config.columns + '"><i class="fa-solid fa-magnifying-glass mb-2 block text-xl text-slate-300" aria-hidden="true"></i><strong class="block text-sm text-slate-700">검색 조건과 일치하는 이벤트가 없습니다.</strong><span class="mt-1 block text-xs">필터를 변경하거나 초기화해 주세요.</span></td></tr>';
        var count = root.querySelector('[data-event-count]');
        if (count) count.textContent = '(' + records.length + ')';
        var status = root.querySelector('[data-event-result-status]');
        if (status) status.textContent = records.length + '건의 이벤트 중 ' + (pageRecords.length ? start + 1 : 0) + '–' + (start + pageRecords.length) + '건을 표시합니다.';
        updateMetrics(root, records);
        renderSeverity(root, state);
        renderPagination(root, state, records.length, totalPages);
    }

    function setDateDialogOpen(root, open, restoreFocus) {
        var state = root._eventListState;
        var dialog = root.querySelector('[data-event-date-dialog]');
        var toggle = root.querySelector('[data-event-date-toggle]');
        if (!dialog || !toggle) return;
        state.dateDialogOpen = open;
        toggle.setAttribute('aria-expanded', String(open));
        dialog.setAttribute('aria-hidden', String(!open));
        dialog.classList.toggle('invisible', !open);
        dialog.classList.toggle('translate-y-1', !open);
        dialog.classList.toggle('opacity-0', !open);
        if (open) {
            root.querySelector('[data-event-date-start]').value = state.dateStart;
            root.querySelector('[data-event-date-end]').value = state.dateEnd;
            root.querySelector('[data-event-date-error]').textContent = '';
            root.querySelector('[data-event-date-start]').focus();
        } else if (restoreFocus) {
            toggle.focus();
        }
    }

    function updateDateLabel(root, state) {
        var label = root.querySelector('[data-event-date-label]');
        if (label) label.textContent = state.dateStart + ' ~ ' + state.dateEnd;
    }

    function applyDateRange(root) {
        var state = root._eventListState;
        var start = root.querySelector('[data-event-date-start]').value;
        var end = root.querySelector('[data-event-date-end]').value;
        var error = root.querySelector('[data-event-date-error]');
        if (!start || !end) {
            error.textContent = '시작일과 종료일을 모두 선택해 주세요.';
            return;
        }
        if (end < start) {
            error.textContent = '종료일은 시작일보다 빠를 수 없습니다.';
            return;
        }
        state.dateStart = start;
        state.dateEnd = end;
        state.page = 1;
        updateDateLabel(root, state);
        render(root);
        setDateDialogOpen(root, false, true);
    }

    function resetDateRange(root, closeDialog) {
        var state = root._eventListState;
        state.dateStart = '2026-05-25';
        state.dateEnd = '2026-05-27';
        state.page = 1;
        var start = root.querySelector('[data-event-date-start]');
        var end = root.querySelector('[data-event-date-end]');
        if (start) start.value = state.dateStart;
        if (end) end.value = state.dateEnd;
        updateDateLabel(root, state);
        render(root);
        if (closeDialog) setDateDialogOpen(root, false, true);
    }

    function reset(root) {
        root.querySelectorAll('select').forEach(function (select) { select.selectedIndex = 0; });
        var state = root._eventListState;
        var keyword = root.querySelector('[name="' + pageConfigs[state.pageType].keywordName + '"]');
        if (keyword) keyword.value = '';
        state.severity = '전체';
        state.keyword = '';
        state.page = 1;
        if (state.pageType === 'all') resetDateRange(root, false);
        readFilters(root, state, false);
        render(root);
    }

    function bind(root) {
        if (root.dataset.eventInteractionsBound === 'true') return;
        root.dataset.eventInteractionsBound = 'true';
        root.addEventListener('click', function (event) {
            if (event.target.closest('[data-event-date-toggle]')) {
                setDateDialogOpen(root, !root._eventListState.dateDialogOpen, false);
                return;
            }
            if (event.target.closest('[data-event-date-apply]')) { applyDateRange(root); return; }
            if (event.target.closest('[data-event-date-reset]')) { resetDateRange(root, true); return; }
            if (event.target.closest('[data-event-date-cancel]')) { setDateDialogOpen(root, false, true); return; }
            var severity = event.target.closest('[data-event-severity]');
            if (severity) {
                root._eventListState.severity = severity.dataset.eventSeverity;
                root._eventListState.page = 1;
                render(root);
                return;
            }
            if (event.target.closest('[data-event-search-button]')) {
                readFilters(root, root._eventListState, true);
                root._eventListState.page = 1;
                render(root);
                return;
            }
            if (event.target.closest('[data-event-reset]')) { reset(root); return; }
            var pageButton = event.target.closest('[data-event-page-number]');
            if (pageButton) {
                root._eventListState.page = Number(pageButton.dataset.eventPageNumber);
                render(root);
                return;
            }
            var pageAction = event.target.closest('[data-event-page-action]');
            if (pageAction) {
                root._eventListState.page += pageAction.dataset.eventPageAction === 'next' ? 1 : -1;
                render(root);
            }
        });
        root.addEventListener('change', function (event) {
            if (!event.target.matches('select')) return;
            readFilters(root, root._eventListState, false);
            root._eventListState.page = 1;
            render(root);
        });
        root.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && root._eventListState.dateDialogOpen) {
                event.preventDefault();
                setDateDialogOpen(root, false, true);
                return;
            }
            if (event.key !== 'Enter' || event.target.name !== pageConfigs[root._eventListState.pageType].keywordName) return;
            event.preventDefault();
            readFilters(root, root._eventListState, true);
            root._eventListState.page = 1;
            render(root);
        });
    }

    window.initializeEventListInteractions = function () {
        var root = document.getElementById('eventPage');
        if (!root || !pageConfigs[root.dataset.eventPage]) return;
        if (activeEventRoot && activeEventRoot !== root && activeEventRoot._eventListState?.dateDialogOpen) {
            setDateDialogOpen(activeEventRoot, false, false);
        }
        activeEventRoot = root;
        if (!root._eventListState) {
            root._eventListState = {pageType: root.dataset.eventPage, severity: '전체', keyword: '', page: 1, dateStart: '2026-05-25', dateEnd: '2026-05-27', dateDialogOpen: false};
            readFilters(root, root._eventListState, false);
        }
        bind(root);
        if (root._eventListState.pageType === 'all') updateDateLabel(root, root._eventListState);
        render(root);
    };

    window.destroyEventDatePicker = function () {
        if (activeEventRoot?._eventListState?.dateDialogOpen) setDateDialogOpen(activeEventRoot, false, false);
        activeEventRoot = null;
    };

    document.addEventListener('DOMContentLoaded', window.initializeEventListInteractions);
}());
