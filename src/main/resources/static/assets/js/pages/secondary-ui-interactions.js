(() => {
    const buttonBase = 'grid size-8 place-items-center rounded-lg border text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40';

    function formatMessage(template, values) {
        return Object.entries(values).reduce((result, [key, value]) => result.replaceAll(`{${key}}`, value), template);
    }

    function renderPagination(container) {
        const section = container.closest('[data-demo-paginated-table]');
        if (!section) return;

        const body = section.querySelector('tbody');
        if (!body) return;
        body.querySelectorAll('[data-pagination-spacer]').forEach(row => row.remove());
        const rows = Array.from(body.querySelectorAll(':scope > tr'));
        const pageSize = Math.max(1, Number(section.dataset.pageSize) || 5);
        const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
        let page = Math.min(Math.max(1, Number(section.dataset.currentPage) || 1), pageCount);
        section.dataset.currentPage = String(page);

        rows.forEach((row, index) => {
            row.hidden = index < (page - 1) * pageSize || index >= page * pageSize;
        });

        const visibleCount = Math.max(0, Math.min(pageSize, rows.length - (page - 1) * pageSize));
        const columnCount = rows[0]?.cells.length || section.querySelectorAll('thead th').length || 1;
        const visibleReferenceRow = rows.find(row => !row.hidden);
        const rowHeight = Math.ceil(visibleReferenceRow?.getBoundingClientRect().height || rows[0]?.getBoundingClientRect().height || 44);
        for (let index = visibleCount; index < pageSize; index += 1) {
            const spacer = document.createElement('tr');
            spacer.dataset.paginationSpacer = 'true';
            spacer.setAttribute('aria-hidden', 'true');
            spacer.style.height = `${rowHeight}px`;
            spacer.innerHTML = `<td colspan="${columnCount}" style="height: ${rowHeight}px">&nbsp;</td>`;
            body.append(spacer);
        }

        const start = rows.length ? (page - 1) * pageSize + 1 : 0;
        const end = Math.min(page * pageSize, rows.length);
        const pages = Array.from({ length: pageCount }, (_, index) => index + 1);
        const labels = section.closest('main')?.dataset || {};
        const summary = formatMessage(labels.paginationSummary || '로컬 데모 {count}건 · {start}–{end} 표시', {count: rows.length, start, end});
        const paginationLabel = formatMessage(labels.paginationLabel || '{label} 페이지', {label: section.dataset.paginationLabel || '데이터 목록'});
        const pageNumber = number => formatMessage(labels.pageNumber || '{page}페이지', {page: number});
        container.innerHTML = `
            <span>${summary}</span>
            <nav class="flex items-center gap-1" aria-label="${paginationLabel}">
                <button class="${buttonBase} ${page === 1 ? 'border-slate-200 text-slate-300' : 'border-slate-200 text-slate-600 hover:border-brand hover:text-brand'}" type="button" data-page-action="previous" aria-label="${labels.previousPage || '이전 페이지'}" ${page === 1 ? 'disabled' : ''}><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>
                ${pages.map(number => `<button class="${buttonBase} ${number === page ? 'border-brand bg-brand text-white' : 'border-slate-200 text-slate-600 hover:border-brand hover:text-brand'}" type="button" data-page-number="${number}" ${number === page ? 'aria-current="page"' : ''} aria-label="${pageNumber(number)}">${number}</button>`).join('')}
                <button class="${buttonBase} ${page === pageCount ? 'border-slate-200 text-slate-300' : 'border-slate-200 text-slate-600 hover:border-brand hover:text-brand'}" type="button" data-page-action="next" aria-label="${labels.nextPage || '다음 페이지'}" ${page === pageCount ? 'disabled' : ''}><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>
            </nav>`;
    }

    function initializePagination() {
        document.querySelectorAll('[data-demo-pagination]').forEach(container => {
            const section = container.closest('[data-demo-paginated-table]');
            if (!section) return;
            if (!section.dataset.paginationBound) {
                section.dataset.paginationBound = 'true';
                section.addEventListener('click', event => {
                    const button = event.target.closest('[data-page-number], [data-page-action]');
                    if (!button || button.disabled) return;
                    const rowCount = section.querySelectorAll('tbody > tr:not([data-pagination-spacer])').length;
                    const pageCount = Math.max(1, Math.ceil(rowCount / (Number(section.dataset.pageSize) || 5)));
                    let page = Number(section.dataset.currentPage) || 1;
                    if (button.dataset.pageNumber) page = Number(button.dataset.pageNumber);
                    if (button.dataset.pageAction === 'previous') page -= 1;
                    if (button.dataset.pageAction === 'next') page += 1;
                    section.dataset.currentPage = String(Math.min(Math.max(page, 1), pageCount));
                    renderPagination(container);
                });
            }
            renderPagination(container);
        });
    }

    function initializeDialogs() {
        if (window.__secondaryDialogEventsBound) return;
        window.__secondaryDialogEventsBound = true;
        document.addEventListener('click', event => {
            const openButton = event.target.closest('[data-demo-dialog-open]');
            if (openButton) {
                const dialog = document.getElementById(openButton.dataset.demoDialogOpen);
                if (dialog?.showModal) dialog.showModal();
                return;
            }
            const closeButton = event.target.closest('[data-demo-dialog-close]');
            if (closeButton) closeButton.closest('dialog')?.close();
        });
    }

    function showGeneratedDialog(title, description, items) {
        document.getElementById('secondaryDemoDialog')?.remove();
        const dialog = document.createElement('dialog');
        dialog.id = 'secondaryDemoDialog';
        dialog.className = 'w-[min(92vw,640px)] rounded-2xl border border-slate-200 bg-white p-0 text-slate-800 shadow-2xl backdrop:bg-slate-950/45';
        dialog.setAttribute('aria-labelledby', 'secondaryDemoDialogTitle');
        dialog.innerHTML = `<div class="flex items-start justify-between border-b border-slate-100 px-5 py-4"><div><h2 id="secondaryDemoDialogTitle" class="font-bold">${title}</h2><p class="mt-1 text-xs text-slate-500">${description}</p></div><button class="grid size-9 place-items-center rounded-full border border-slate-200 text-slate-500 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40" type="button" data-demo-dialog-close aria-label="창 닫기"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div><div class="grid gap-3 p-5 sm:grid-cols-3">${items.map(item => `<article class="rounded-xl border border-slate-200 bg-slate-50 p-4"><i class="${item.icon} text-2xl text-brand" aria-hidden="true"></i><strong class="mt-3 block text-sm">${item.title}</strong><span class="mt-1 block text-xs text-slate-500">${item.detail}</span></article>`).join('')}</div><p class="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">로컬에서 결정적으로 표시되는 데모 정보입니다.</p>`;
        document.body.append(dialog);
        dialog.addEventListener('click', event => {
            if (event.target === dialog) dialog.close();
        });
        dialog.addEventListener('close', () => dialog.remove(), { once: true });
        dialog.showModal();
    }

    function fieldText(row, field) {
        return row?.querySelector('[data-table-field="' + field + '"]')?.textContent.trim() || '';
    }

    function showEnvironmentLocationDrawer(trigger) {
        const root = document.getElementById('environmentLocationDrawer');
        const page = document.getElementById('environmentPage');
        if (!root || !page || !window.AppDrawer) return;
        const selectedId = fieldText(document.querySelector('input[name="environmentSelection"]:checked')?.closest('tr'), 'id')
            || page.querySelector('[data-environment-detail-header] strong')?.textContent.trim()
            || 'ENV-001';
        const suffix = Number(selectedId.match(/\d+/)?.[0] || 1);
        const zones = [page.dataset.zoneA, page.dataset.zoneB, page.dataset.zoneRoof];
        root.querySelector('[data-environment-drawer-id]').textContent = selectedId;
        root.querySelector('[data-environment-drawer-zone]').textContent = zones[(suffix - 1) % zones.length];
        root.querySelector('[data-environment-drawer-coordinates]').textContent = `${(35.12345 + suffix * 0.00031).toFixed(5)}, ${(128.56789 + suffix * 0.00027).toFixed(5)}`;
        root.querySelector('[data-environment-drawer-status]').textContent = suffix % 6 === 0 ? page.dataset.inspectionRequired : page.dataset.normal;
        root.querySelector('[data-environment-drawer-status]').className = suffix % 6 === 0 ? 'font-bold text-amber-600' : 'font-bold text-emerald-600';

        window.AppDrawer.open('environmentLocationDrawer', trigger);
    }

    window.closeEnvironmentLocationDrawer = function (restoreFocus = true) {
        window.AppDrawer?.close('environmentLocationDrawer', restoreFocus);
    };

    window.destroyEnvironmentLocationDrawer = function () {
        window.AppDrawer?.close('environmentLocationDrawer', false);
    };

    function navigateTo(path) {
        const link = document.createElement('a');
        link.href = path;
        link.hidden = true;
        document.body.append(link);
        link.click();
        link.remove();
    }

    function initializeActionButtons() {
        const path = window.location.pathname;
        const targets = {
            '/equipment': '/events', '/equipment/pv': '/events', '/equipment/pcs': '/events/pcs',
            '/equipment/bms': '/events/bms', '/equipment/communications': '/events',
            '/inverters': '/inverters/faults', '/inverters/realtime': '/inverters/faults'
        };

        document.querySelectorAll('button').forEach(button => {
            const label = button.textContent.trim();
            if (button.hasAttribute('@click') || button.dataset.secondaryActionBound || button.dataset.anomalyOpen || button.dataset.drawerTarget) return;
            if (!/더보기|전체 보기|자세히 보기|위치 보기|갤러리 보기|View More|View All|View Details|View Location|View Gallery/i.test(label) && !button.dataset.environmentLocationOpen) return;
            button.dataset.secondaryActionBound = 'true';
            button.classList.add('focus-visible:outline-none', 'focus-visible:ring-2', 'focus-visible:ring-brand/40');

            button.addEventListener('click', () => {
                const cardTitle = button.closest('article, section')?.querySelector('h2, h3')?.textContent.trim() || '';
                if (path === '/maintenance' && label.includes('갤러리')) {
                    showGeneratedDialog('유지보수 작업 갤러리', '최근 현장 점검 기록 3건', [
                        { icon: 'fa-solid fa-microchip', title: '인버터 #3 IGBT 수리', detail: '2026.05.21 · Plant A' },
                        { icon: 'fa-solid fa-solar-panel', title: 'Plant B 정기 점검', detail: '2026.05.20 · 접속함 #2' },
                        { icon: 'fa-solid fa-spray-can-sparkles', title: '모듈 C 세척 작업', detail: '2026.05.20 · Plant A' }
                    ]);
                    return;
                }
                if (path === '/equipment/environment' && button.dataset.environmentLocationOpen !== undefined) {
                    showEnvironmentLocationDrawer(button);
                    return;
                }
                if (path.startsWith('/events')) {
                    const list = button.closest('article')?.querySelector('ul');
                    if (!list) return;
                    const expanded = button.getAttribute('aria-expanded') === 'true';
                    list.querySelectorAll('[data-secondary-extra]').forEach(item => item.hidden = expanded);
                    if (!list.querySelector('[data-secondary-extra]')) {
                        ['통신 상태 자동 복구', '센서 임계값 정상화', '현장 점검 확인 완료'].forEach((text, index) => {
                            const item = document.createElement('li');
                            item.dataset.secondaryExtra = 'true';
                            item.className = 'flex items-center gap-2 border-t border-slate-100 py-2.5';
                            item.innerHTML = `<i class="fa-solid fa-circle-check text-emerald-500" aria-hidden="true"></i><span class="flex-1 font-semibold">${text}</span><time class="text-[10px] text-slate-400">0${8 - index}:2${index}</time>`;
                            list.append(item);
                        });
                    }
                    button.setAttribute('aria-expanded', String(!expanded));
                    button.firstChild.textContent = expanded ? '더보기 ' : '접기 ';
                    return;
                }
                const destination = path === '/equipment/environment' ? '/events' : targets[path];
                if (destination) navigateTo(destination);
            });
        });
    }

    function initializeTableRadioRows(table) {
        if (!table) return;
        const rows = Array.from(table.querySelectorAll('tbody > tr:not([data-pagination-spacer])'));
        rows.forEach(row => {
            const radio = row.querySelector('input[type="radio"]');
            if (!radio) return;
            row.tabIndex = 0;
            row.classList.add('cursor-pointer', 'focus-visible:outline-none', 'focus-visible:ring-2', 'focus-visible:ring-inset', 'focus-visible:ring-brand/40');
            row.setAttribute('aria-selected', String(radio.checked));
        });
        if (table.dataset.radioRowsBound === 'true') return;
        table.dataset.radioRowsBound = 'true';
        table.addEventListener('change', event => {
            if (!event.target.matches('tbody input[type="radio"]')) return;
            rows.forEach(row => row.setAttribute('aria-selected', String(row.contains(event.target))));
        });
        table.addEventListener('click', event => {
            if (event.target.closest('input, button, a, label, select, textarea')) return;
            const row = event.target.closest('tbody > tr:not([data-pagination-spacer])');
            const radio = row?.querySelector('input[type="radio"]');
            if (!radio || radio.disabled) return;
            radio.click();
            radio.focus({preventScroll: true});
        });
        table.addEventListener('keydown', event => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            const row = event.target.closest('tbody > tr:not([data-pagination-spacer])');
            if (!row || event.target !== row) return;
            const radio = row.querySelector('input[type="radio"]');
            if (!radio || radio.disabled) return;
            event.preventDefault();
            radio.click();
            radio.focus({preventScroll: true});
        });
    }

    window.initializeCombinerSelection = () => {
        if (window.location.pathname !== '/equipment/communications') return;
        const page = document.getElementById('communicationsPage');
        const table = page?.querySelector('[data-combiner-sort]')?.closest('section')?.querySelector('table');
        const rows = Array.from(table?.querySelectorAll('tbody > tr') || []);
        const detailHeader = page?.querySelector('[data-combiner-detail-title]')?.parentElement;
        rows.forEach((row, index) => {
            const cell = row.querySelector('[data-table-field="select"]');
            if (!cell) return;
            let radio = cell.querySelector('input[type="radio"]');
            if (!radio) {
                const name = fieldText(row, 'name');
                const ariaLabel = (page?.dataset.selectCombiner || 'Select {name}').replace('{name}', name);
                cell.innerHTML = `<label class="grid place-items-center"><input class="size-4 accent-[#346FB2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40" type="radio" name="combinerSelection" aria-label="${ariaLabel}" ${index === 0 ? 'checked' : ''}></label>`;
                radio = cell.querySelector('input');
            }
            if (radio.dataset.bound) return;
            radio.dataset.bound = 'true';
            radio.addEventListener('change', () => {
                rows.forEach(item => item.classList.remove('bg-brand/[0.045]'));
                row.classList.add('bg-brand/[0.045]');
                if (detailHeader) {
                    const values = detailHeader.querySelectorAll('strong, span.font-semibold');
                    if (values[0]) values[0].textContent = fieldText(row, 'id');
                    if (values[1]) values[1].textContent = `(${fieldText(row, 'name')})`;
                }
            });
        });
        initializeTableRadioRows(table);

        const sortButton = page?.querySelector('[data-combiner-sort]');
        if (sortButton && !sortButton.dataset.sortBound) {
            sortButton.dataset.sortBound = 'true';
            sortButton.setAttribute('aria-haspopup', 'menu');
            sortButton.setAttribute('aria-expanded', 'false');
            const wrapper = sortButton.parentElement;
            wrapper.classList.add('relative');
            const menu = document.createElement('div');
            menu.hidden = true;
            menu.className = 'absolute right-0 top-full z-30 mt-2 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-xl';
            menu.setAttribute('role', 'menu');
            menu.setAttribute('aria-label', page.dataset.sortAria);
            const statusPriority = {[page.dataset.failure]: 0, [page.dataset.warning]: 1, [page.dataset.normal]: 2};
            const locale = document.documentElement.lang || 'en';
            const options = [
                { label: page.dataset.sortStatus, compare: (a, b) => (statusPriority[fieldText(a, 'status')] ?? 3) - (statusPriority[fieldText(b, 'status')] ?? 3) },
                { label: page.dataset.sortId, compare: (a, b) => fieldText(a, 'id').localeCompare(fieldText(b, 'id'), locale, { numeric: true }) },
                { label: page.dataset.sortDeviation, compare: (a, b) => parseFloat(fieldText(b, 'deviation')) - parseFloat(fieldText(a, 'deviation')) },
                { label: page.dataset.sortRecent, compare: (a, b) => fieldText(b, 'time').localeCompare(fieldText(a, 'time')) }
            ];
            options.forEach(option => {
                const item = document.createElement('button');
                item.type = 'button';
                item.className = 'block w-full rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40';
                item.setAttribute('role', 'menuitem');
                item.textContent = option.label;
                item.addEventListener('click', () => {
                    rows.slice().sort(option.compare).forEach(row => table.tBodies[0].append(row));
                    sortButton.innerHTML = `${option.label} <i class="fa-solid fa-chevron-down ml-1 text-[9px]" aria-hidden="true"></i>`;
                    menu.hidden = true;
                    sortButton.setAttribute('aria-expanded', 'false');
                });
                menu.append(item);
            });
            wrapper.append(menu);
            sortButton.addEventListener('click', () => {
                menu.hidden = !menu.hidden;
                sortButton.setAttribute('aria-expanded', String(!menu.hidden));
                if (!menu.hidden) menu.querySelector('button')?.focus();
            });
            menu.addEventListener('keydown', event => {
                if (event.key !== 'Escape') return;
                menu.hidden = true;
                sortButton.setAttribute('aria-expanded', 'false');
                sortButton.focus();
            });
        }
    };

    window.initializeEnvironmentSelection = () => {
        if (window.location.pathname !== '/equipment/environment') return;
        const page = document.getElementById('environmentPage');
        const table = page?.querySelector('[data-demo-paginated-table] table');
        const rows = Array.from(table?.querySelectorAll('tbody > tr:not([data-pagination-spacer])') || []);
        const detailHeader = page?.querySelector('[data-environment-detail-header]');
        rows.forEach((row, index) => {
            const cell = row.querySelector('[data-table-field="select"]');
            if (!cell) return;
            let radio = cell.querySelector('input[type="radio"]');
            if (!radio) {
                const sensorId = fieldText(row, 'id') || `ENV-${String(index + 1).padStart(3, '0')}`;
                const ariaLabel = (page?.dataset.selectSensor || 'Select {id}').replace('{id}', sensorId);
                cell.innerHTML = `<label class="grid place-items-center"><input class="size-4 accent-[#346FB2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40" type="radio" name="environmentSelection" aria-label="${ariaLabel}" ${index === 0 ? 'checked' : ''}></label>`;
                radio = cell.querySelector('input');
            }
            if (radio.dataset.bound) return;
            radio.dataset.bound = 'true';
            radio.addEventListener('change', () => {
                rows.forEach(item => {
                    item.classList.remove('bg-brand/[0.045]');
                    item.setAttribute('aria-selected', 'false');
                });
                row.classList.add('bg-brand/[0.045]');
                row.setAttribute('aria-selected', 'true');
                if (!detailHeader) return;
                const id = detailHeader.querySelector('strong');
                const time = detailHeader.querySelector('time');
                if (id) id.textContent = fieldText(row, 'id');
                if (time) time.textContent = (page?.dataset.asOf || '{time} as of').replace('{time}', fieldText(row, 'time'));
            });
        });
        initializeTableRadioRows(table);
    };

    window.initializeRegionalStatusInteractions = () => {
        window._regionalStatusAbortController?.abort();
        window._regionalStatusAbortController = null;
        if (window.location.pathname !== '/plants/regional-status') return;
        const controls = document.querySelector('[data-regional-controls]');
        const todayButton = document.getElementById('regionalTodayButton');
        const filterButton = document.getElementById('regionalFilterButton');
        const status = document.getElementById('regionalFilterStatus');
        if (!controls || !todayButton || !filterButton) return;
        const labels = controls.dataset;
        const regions = [
            {value: 'all', label: labels.regionAll || '전체'},
            {value: 'jeonbuk', label: labels.regionJeonbuk || '전북'},
            {value: 'jeonnam', label: labels.regionJeonnam || '전남'},
            {value: 'gwangju', label: labels.regionGwangju || '광주'}
        ];

        const controller = new AbortController();
        const listenerOptions = {signal: controller.signal};
        window._regionalStatusAbortController = controller;
        document.getElementById('regionalFilterPanel')?.remove();
        todayButton.title = labels.todayDemo || '오늘 기준 로컬 데모 데이터가 적용되어 있습니다.';
        const panel = document.createElement('div');
        panel.id = 'regionalFilterPanel';
        panel.hidden = true;
        panel.className = 'absolute right-0 top-full z-30 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-3 shadow-xl';
        panel.innerHTML = `<p class="text-xs font-bold text-slate-500">${labels.displayRegion || '표시 지역'}</p><div class="mt-2 grid gap-1" role="radiogroup" aria-label="${labels.selectRegion || '지역 선택'}">` + regions.map((region, index) => `<label class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-slate-50"><input class="accent-[#346FB2]" type="radio" name="regionalDemoFilter" value="${region.value}" ${index === 0 ? 'checked' : ''}>${region.label}</label>`).join('') + `</div><p class="mt-2 text-[10px] text-slate-400">${labels.demoOnly || '로컬 데모 데이터에만 적용됩니다.'}</p>`;
        controls.append(panel);

        const closePanel = ({restoreFocus = false} = {}) => {
            if (panel.hidden) return;
            panel.hidden = true;
            filterButton.setAttribute('aria-expanded', 'false');
            if (restoreFocus) filterButton.focus();
        };

        filterButton.addEventListener('click', () => {
            const shouldOpen = panel.hidden;
            panel.hidden = !shouldOpen;
            filterButton.setAttribute('aria-expanded', String(shouldOpen));
            if (shouldOpen) panel.querySelector('input:checked')?.focus();
        }, listenerOptions);
        todayButton.addEventListener('click', () => {
            todayButton.setAttribute('aria-pressed', 'true');
            todayButton.title = labels.todayDemo || '오늘 기준 로컬 데모 데이터가 적용되어 있습니다.';
            todayButton.classList.add('ring-2', 'ring-brand/20');
            if (status) status.textContent = labels.todayDemo || '오늘 기준 로컬 데모 데이터가 적용되어 있습니다.';
            window.setTimeout(() => todayButton.classList.remove('ring-2', 'ring-brand/20'), 500);
        }, listenerOptions);
        panel.addEventListener('change', event => {
            const regionKey = event.target.value;
            const region = regions.find(item => item.value === regionKey) || regions[0];
            document.querySelectorAll('[data-regional-filter-table] tbody > tr').forEach(row => {
                row.hidden = regionKey !== 'all' && row.dataset.region !== regionKey;
            });
            const buttonLabel = filterButton.querySelector('span');
            if (buttonLabel) buttonLabel.textContent = regionKey === 'all' ? (labels.filterLabel || '지역 필터') : region.label;
            if (status) status.textContent = (labels.filterApplied || '{region} 지역 필터가 적용되었습니다.').replace('{region}', region.label);
            closePanel();
        }, listenerOptions);
        document.addEventListener('pointerdown', event => {
            if (!panel.hidden && !panel.contains(event.target) && !filterButton.contains(event.target)) closePanel();
        }, listenerOptions);
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && !panel.hidden) closePanel({restoreFocus: true});
        }, listenerOptions);
    };

    window.initializeSecondaryUiInteractions = () => {
        initializePagination();
        initializeDialogs();
        initializeActionButtons();
        window.initializeCombinerSelection();
        window.initializeEnvironmentSelection();
        window.initializeRegionalStatusInteractions();
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', window.initializeSecondaryUiInteractions, { once: true });
    } else {
        window.initializeSecondaryUiInteractions();
    }
})();
