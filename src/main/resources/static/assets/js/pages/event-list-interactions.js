(function () {
    var configs = {
        all: {pageSize: 8, columns: 10, keyword: 'eventSearch', target: 24, plant: 3, type: 4, status: 6},
        bms: {pageSize: 10, columns: 12, keyword: 'bmsEventSearch', target: 18, rack: 4},
        pcs: {pageSize: 9, columns: 12, keyword: 'pcsEventSearch', target: 18, unit: 4, status: 8}
    };
    var activeRoot = null;

    function messages(root) {
        return root.querySelector('#eventMessages')?.dataset || {};
    }

    function format(template) {
        var values = Array.prototype.slice.call(arguments, 1);
        return String(template).replace(/\{(\d+)}/g, function (_, index) { return values[Number(index)] ?? ''; });
    }

    function escapeHtml(value) {
        return String(value).replace(/[&<>"]/g, function (character) {
            return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[character];
        });
    }

    function captureRecords(root) {
        var rows = Array.from(root.querySelectorAll('[data-event-list] tbody tr'));
        var m = messages(root);
        var records = rows.map(function (row, index) {
            var cells = Array.from(row.cells);
            var values = cells.map(function (cell) { return cell.textContent.trim(); });
            var severity = values[1] === m.fault ? 'FAULT' : (values[1] === m.warning ? 'WARNING' : 'INFO');
            return {html: row.outerHTML, cells: values, severity: severity};
        });
        var target = configs[root.dataset.eventPage].target;
        return Array.from({length: target}, function (_, index) {
            var record = records[index % records.length];
            return {html: record.html, cells: record.cells.slice(), severity: record.severity};
        });
    }

    function readFilters(root, state, keyword) {
        function selected(name) {
            var field = root.querySelector('[name="' + name + '"]');
            return field ? {index: field.selectedIndex, value: field.value} : {index: 0, value: ''};
        }
        if (state.pageType === 'all') {
            state.plant = selected('eventPlant');
            state.type = selected('eventEquipment');
            state.status = selected('eventStatus');
        } else if (state.pageType === 'bms') state.rack = selected('bmsRack');
        else {
            state.unit = selected('pcsUnit');
            state.status = selected('pcsEventStatus');
        }
        if (keyword) state.keyword = (root.querySelector('[name="' + configs[state.pageType].keyword + '"]')?.value || '').trim().toLocaleLowerCase(document.documentElement.lang);
    }

    function filtered(root, state) {
        var config = configs[state.pageType];
        var severityButtons = Array.from(root.querySelectorAll('[data-event-severity]'));
        var severityLabel = severityButtons.find(function (button) { return button.dataset.eventSeverity === state.severity; })?.textContent.trim();
        var resolvedLabel = severityButtons.find(function (button) { return button.dataset.eventSeverity === 'RESOLVED'; })?.textContent.trim();
        return state.records.filter(function (record) {
            if (state.severity !== 'ALL') {
                var rowText = record.cells.join(' ');
                if (state.severity === 'RESOLVED' ? !rowText.includes(resolvedLabel) : record.cells[1] !== severityLabel) return false;
            }
            if (state.pageType === 'all') {
                if (state.plant.index && record.cells[config.plant] !== state.plant.value) return false;
                if (state.type.index && record.cells[config.type] !== state.type.value) return false;
                if (state.status.index && record.cells[config.status] !== state.status.value) return false;
            } else if (state.pageType === 'bms') {
                if (state.rack.index && !record.cells[config.rack].startsWith('R-0' + state.rack.index)) return false;
            } else {
                if (state.unit.index && record.cells[config.unit] !== state.unit.value) return false;
                if (state.status.index && record.cells[config.status] !== state.status.value) return false;
            }
            return !state.keyword || record.cells.some(function (cell) { return cell.toLocaleLowerCase(document.documentElement.lang).includes(state.keyword); });
        });
    }

    function renderSeverity(root, state) {
        var removable = ['text-slate-600','text-rose-600','text-amber-600','text-orange-600','text-blue-600','text-emerald-600','hover:bg-slate-100','hover:bg-rose-50','hover:bg-amber-50','hover:bg-orange-50','hover:bg-blue-50','hover:bg-emerald-50'];
        var tones = {ALL:['text-slate-600','hover:bg-slate-100'],FAULT:['text-rose-600','hover:bg-rose-50'],WARNING:['text-amber-600','hover:bg-amber-50'],INFO:['text-blue-600','hover:bg-blue-50'],RESOLVED:['text-emerald-600','hover:bg-emerald-50']};
        root.querySelectorAll('[data-event-severity]').forEach(function (button) {
            var selected = button.dataset.eventSeverity === state.severity;
            button.classList.remove.apply(button.classList, removable);
            button.setAttribute('aria-pressed', String(selected));
            button.classList.toggle('bg-brand', selected);
            button.classList.toggle('text-white', selected);
            button.classList.toggle('font-bold', selected);
            button.classList.toggle('font-semibold', !selected);
            if (!selected) button.classList.add.apply(button.classList, tones[button.dataset.eventSeverity]);
        });
    }

    function renderPagination(root, state, total, pages) {
        var config = configs[state.pageType], m = messages(root);
        var start = total ? (state.page - 1) * config.pageSize + 1 : 0;
        var end = Math.min(state.page * config.pageSize, total);
        var numbers = Array.from({length: pages}, function (_, index) {
            var page = index + 1, current = page === state.page;
            return '<button class="grid size-8 place-items-center rounded-lg ' + (current ? 'bg-brand font-bold text-white' : 'hover:bg-slate-100') + ' focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40" type="button" data-event-page-number="' + page + '"' + (current ? ' aria-current="page"' : '') + ' aria-label="' + escapeHtml(format(m.pageNumber, page)) + '">' + page + '</button>';
        }).join('');
        root.querySelector('[data-event-pagination]').innerHTML = '<span>' + escapeHtml(format(m.pagination, total, start, end)) + '</span><nav class="flex items-center gap-1" aria-label="' + escapeHtml(format(m.pageLabel, '')) + '"><button class="grid size-8 place-items-center rounded-lg border border-slate-200 disabled:text-slate-300" type="button" data-event-page-action="previous" aria-label="' + escapeHtml(m.previous) + '"' + (state.page === 1 ? ' disabled' : '') + '><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>' + numbers + '<button class="grid size-8 place-items-center rounded-lg border border-slate-200 disabled:text-slate-300" type="button" data-event-page-action="next" aria-label="' + escapeHtml(m.next) + '"' + (state.page === pages ? ' disabled' : '') + '><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button></nav><span>' + escapeHtml(format(m.perPage, config.pageSize)) + '</span>';
    }

    function render(root) {
        var state = root._eventState, config = configs[state.pageType], records = filtered(root, state);
        var pages = Math.max(1, Math.ceil(records.length / config.pageSize));
        state.page = Math.min(state.page, pages);
        var start = (state.page - 1) * config.pageSize, current = records.slice(start, start + config.pageSize);
        var body = root.querySelector('[data-event-list] tbody'), m = messages(root);
        body.innerHTML = current.length ? current.map(function (record) { return record.html; }).join('') + Array.from({length: config.pageSize - current.length}, function () { return '<tr aria-hidden="true" data-pagination-spacer><td colspan="' + config.columns + '">&nbsp;</td></tr>'; }).join('') : '<tr><td class="px-4 py-12 text-center text-slate-500" colspan="' + config.columns + '"><strong class="block text-sm text-slate-700">' + escapeHtml(m.empty) + '</strong><span class="mt-1 block text-xs">' + escapeHtml(m.emptyHint) + '</span></td></tr>';
        var count = root.querySelector('[data-event-count]'); if (count) count.textContent = '(' + records.length + ')';
        var status = root.querySelector('[data-event-result-status]'); if (status) status.textContent = format(m.resultStatus, current.length ? start + 1 : 0, start + current.length, records.length);
        var metricValues = [records.length, records.filter(function(r){return r.severity==='FAULT';}).length, records.filter(function(r){return r.severity==='WARNING';}).length, records.filter(function(r){return r.severity==='INFO';}).length, records.filter(function(r){return r.cells.join(' ').includes(messages(root).resolved);}).length];
        root.querySelectorAll('[data-event-metrics] article').forEach(function(card,index){var value=card.querySelectorAll('p')[1]?.querySelector('span:first-child');if(value)value.textContent=metricValues[index];var detail=card.querySelectorAll('p')[2];if(detail)detail.textContent=m.currentFilter;});
        renderSeverity(root, state); renderPagination(root, state, records.length, pages);
    }

    function reset(root) {
        root.querySelectorAll('select').forEach(function (select) { select.selectedIndex = 0; });
        var state = root._eventState, input = root.querySelector('[name="' + configs[state.pageType].keyword + '"]');
        if (input) input.value = '';
        state.severity = 'ALL'; state.keyword = ''; state.page = 1;
        readFilters(root, state, false); render(root);
    }

    function setDateDialog(root, open, restoreFocus) {
        var dialog = root.querySelector('[data-event-date-dialog]');
        var toggle = root.querySelector('[data-event-date-toggle]');
        if (!dialog || !toggle) return;
        root._eventState.dateDialogOpen = open;
        toggle.setAttribute('aria-expanded', String(open));
        dialog.setAttribute('aria-hidden', String(!open));
        dialog.classList.toggle('invisible', !open);
        dialog.classList.toggle('translate-y-1', !open);
        dialog.classList.toggle('opacity-0', !open);
        if (open) root.querySelector('[data-event-date-start]')?.focus();
        else if (restoreFocus) toggle.focus();
    }

    function applyDateRange(root) {
        var start = root.querySelector('[data-event-date-start]')?.value;
        var end = root.querySelector('[data-event-date-end]')?.value;
        var error = root.querySelector('[data-event-date-error]');
        if (!start || !end) { error.textContent = messages(root).dateRequired; return; }
        if (end < start) { error.textContent = messages(root).dateInvalid; return; }
        root.querySelector('[data-event-date-label]').textContent = start + ' ~ ' + end;
        error.textContent = '';
        setDateDialog(root, false, true);
    }

    function bind(root) {
        if (root.dataset.eventInteractionsBound === 'true') return;
        root.dataset.eventInteractionsBound = 'true';
        root.addEventListener('click', function (event) {
            if (event.target.closest('[data-event-date-toggle]')) { setDateDialog(root, !root._eventState.dateDialogOpen, false); return; }
            if (event.target.closest('[data-event-date-apply]')) { applyDateRange(root); return; }
            if (event.target.closest('[data-event-date-cancel]')) { setDateDialog(root, false, true); return; }
            if (event.target.closest('[data-event-date-reset]')) {
                root.querySelector('[data-event-date-start]').value = '2026-05-25';
                root.querySelector('[data-event-date-end]').value = '2026-05-27';
                root.querySelector('[data-event-date-label]').textContent = '2026-05-25 ~ 2026-05-27';
                setDateDialog(root, false, true);
                return;
            }
            var severity = event.target.closest('[data-event-severity]');
            if (severity) { root._eventState.severity = severity.dataset.eventSeverity; root._eventState.page = 1; render(root); return; }
            if (event.target.closest('[data-event-search-button]')) { readFilters(root, root._eventState, true); root._eventState.page = 1; render(root); return; }
            if (event.target.closest('[data-event-reset]')) { reset(root); return; }
            var number = event.target.closest('[data-event-page-number]');
            if (number) { root._eventState.page = Number(number.dataset.eventPageNumber); render(root); return; }
            var action = event.target.closest('[data-event-page-action]');
            if (action) { root._eventState.page += action.dataset.eventPageAction === 'next' ? 1 : -1; render(root); }
        });
        root.addEventListener('change', function (event) { if (event.target.matches('select')) { readFilters(root, root._eventState, false); root._eventState.page = 1; render(root); } });
        root.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && root._eventState.dateDialogOpen) { event.preventDefault(); setDateDialog(root, false, true); return; }
            if (event.key === 'Enter' && event.target.name === configs[root._eventState.pageType].keyword) { event.preventDefault(); readFilters(root, root._eventState, true); root._eventState.page = 1; render(root); }
        });
    }

    window.initializeEventListInteractions = function () {
        var root = document.getElementById('eventPage');
        if (!root || !configs[root.dataset.eventPage]) return;
        activeRoot = root;
        if (!root._eventState) {
            root._eventState = {pageType: root.dataset.eventPage, severity: 'ALL', keyword: '', page: 1, dateDialogOpen: false};
            root._eventState.records = captureRecords(root);
            readFilters(root, root._eventState, false);
        }
        bind(root); render(root);
    };
    window.destroyEventDatePicker = function () { activeRoot = null; };
    document.addEventListener('DOMContentLoaded', window.initializeEventListInteractions);
}());
