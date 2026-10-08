(function () {
    var rawRecords = [
        [1, 126.2, 'sunny'], [2, 112.1, 'sunny'], [3, 134.3, 'sunny'], [4, 120.2, 'cloudy'],
        [5, 120.3, 'sunny'], [6, 140.0, 'sunny'], [7, 112.3, 'sunny'], [8, 107.1, 'rainy'],
        [9, 133.6, 'sunny'], [10, 122.3, 'rainy'], [11, 138.7, 'sunny'], [12, 112.2, 'cloudy'],
        [13, 113.0, 'sunny'], [14, 105.4, 'rainy'], [15, 120.4, 'rainy'], [16, 134.2, 'sunny'],
        [17, 133.0, 'cloudy'], [18, 117.3, 'cloudy'], [19, 130.2, 'sunny'], [20, 101.5, 'sunny'],
        [21, 124.7, 'rainy'], [22, 117.9, 'cloudy'], [23, 137.5, 'sunny'], [24, 126.2, 'cloudy'],
        [25, 115.0, 'sunny'], [26, 130.3, 'sunny'], [27, 122.2, 'sunny'], [28, 100.9, 'cloudy'],
        [29, 131.5, 'sunny'], [30, 102.2, 'sunny'], [31, 134.2, 'sunny']
    ];

    var generationRecords = rawRecords.map(function (record) {
        return {
            date: '2026-05-' + String(record[0]).padStart(2, '0'),
            generation: record[1],
            weather: record[2],
            revenue: Math.round(record[1] * 198000)
        };
    });

    var monthlyGenerationTarget = 3650;
    var dailyGenerationTarget = 120;

    function pad(value) {
        return String(value).padStart(2, '0');
    }

    function toDateKey(date) {
        return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
    }

    function messages(root) {
        return root.dataset;
    }

    function weatherConfig(root) {
        var labels = messages(root);
        return {
            sunny: {label: labels.sunny, icon: 'fa-sun', iconClass: 'text-orange-400', backgroundClass: 'bg-orange-50'},
            cloudy: {label: labels.cloudy, icon: 'fa-cloud', iconClass: 'text-slate-400', backgroundClass: 'bg-slate-100'},
            rainy: {label: labels.rainy, icon: 'fa-cloud-showers-heavy', iconClass: 'text-blue-400', backgroundClass: 'bg-blue-50'}
        };
    }

    function formatNumber(root, value) {
        return Math.round(value).toLocaleString(messages(root).locale);
    }

    function formatPeriod(state) {
        if (state.view === 'month') return state.cursor.getFullYear() + '. ' + pad(state.cursor.getMonth() + 1);
        if (state.view === 'day') return state.cursor.getFullYear() + '. ' + pad(state.cursor.getMonth() + 1) + '. ' + pad(state.cursor.getDate());

        var start = new Date(state.cursor);
        start.setDate(start.getDate() - start.getDay());
        var end = new Date(start);
        end.setDate(end.getDate() + 6);
        return pad(start.getMonth() + 1) + '. ' + pad(start.getDate()) + ' ~ ' + pad(end.getMonth() + 1) + '. ' + pad(end.getDate());
    }

    function getVisibleDates(state) {
        if (state.view === 'day') return [new Date(state.cursor)];

        var start = new Date(state.cursor);
        if (state.view === 'month') {
            start = new Date(state.cursor.getFullYear(), state.cursor.getMonth(), 1);
            start.setDate(start.getDate() - start.getDay());
            return Array.from({length: 42}, function (_, index) {
                var date = new Date(start);
                date.setDate(date.getDate() + index);
                return date;
            });
        }

        start.setDate(start.getDate() - start.getDay());
        return Array.from({length: 7}, function (_, index) {
            var date = new Date(start);
            date.setDate(date.getDate() + index);
            return date;
        });
    }

    function getMonthRecords(state) {
        var prefix = state.cursor.getFullYear() + '-' + pad(state.cursor.getMonth() + 1) + '-';
        return generationRecords.filter(function (record) { return record.date.startsWith(prefix); });
    }

    function renderWeekdays(root, state) {
        var header = root.querySelector('#calendarWeekdayHeader');
        var locale = messages(root).locale;
        var labels = Array.from({length: 7}, function (_, index) { return new Intl.DateTimeFormat(locale, {weekday: 'short'}).format(new Date(2026, 0, 4 + index)); });
        if (state.view !== 'month') {
            header.className = 'hidden';
            header.innerHTML = '';
            return;
        }
        header.className = 'grid grid-cols-7 divide-x divide-slate-200 border-b border-slate-300 bg-slate-50 text-center text-xs font-bold text-slate-500';
        header.innerHTML = labels.map(function (label, index) {
            var color = index === 0 ? ' text-rose-500' : index === 6 ? ' text-blue-500' : '';
            return '<div class="py-3' + color + '">' + label + '</div>';
        }).join('');
    }

    function renderSelectedRecord(root, state) {
        var dateKey = toDateKey(state.cursor);
        var record = generationRecords.find(function (item) { return item.date === dateKey; });
        var labels = messages(root);
        root.querySelector('#calendarSelectedDate').textContent = new Intl.DateTimeFormat(labels.locale, {year: 'numeric', month: 'long', day: 'numeric'}).format(state.cursor);

        var weather = weatherConfig(root)[record?.weather] || {label: labels.noData, icon: 'fa-minus', iconClass: 'text-slate-400', backgroundClass: 'bg-slate-100'};
        var iconBox = root.querySelector('#calendarSelectedWeatherIcon');
        iconBox.className = 'grid size-10 place-items-center rounded-xl text-xl ' + weather.iconClass + ' ' + weather.backgroundClass;
        iconBox.innerHTML = '<i class="fa-solid ' + weather.icon + '" aria-hidden="true"></i>';
        root.querySelector('#calendarSelectedWeather').textContent = weather.label;
        root.querySelector('#calendarSelectedGeneration').textContent = record ? record.generation.toFixed(1) : '-';
        root.querySelector('#calendarSelectedRevenue').textContent = record ? formatNumber(root, record.revenue) : '-';

        var performance = root.querySelector('#calendarSelectedPerformance');
        if (!record) {
            performance.textContent = labels.noData;
            performance.className = 'font-bold text-slate-400';
        } else if (record.generation >= 120) {
            performance.textContent = labels.aboveTarget;
            performance.className = 'font-bold text-emerald-600';
        } else {
            performance.textContent = labels.belowTarget;
            performance.className = 'font-bold text-amber-600';
        }
    }

    function renderMonthlySummary(root, state) {
        var labels = messages(root);
        var records = getMonthRecords(state);
        var totalGeneration = records.reduce(function (sum, record) { return sum + record.generation; }, 0);
        var totalRevenue = records.reduce(function (sum, record) { return sum + record.revenue; }, 0);
        var peak = records.reduce(function (result, record) { return !result || record.generation > result.generation ? record : result; }, null);
        var weatherCounts = records.reduce(function (counts, record) {
            counts[record.weather] += 1;
            return counts;
        }, {sunny: 0, cloudy: 0, rainy: 0});
        var denominator = records.length || 1;
        var ratios = {
            sunny: Math.round(weatherCounts.sunny / denominator * 100),
            cloudy: Math.round(weatherCounts.cloudy / denominator * 100),
            rainy: Math.round(weatherCounts.rainy / denominator * 100)
        };

        root.querySelector('#calendarMonthlySummaryPeriod').textContent = new Intl.DateTimeFormat(labels.locale, {year: 'numeric', month: 'long'}).format(state.cursor) + ' · Plant A';
        root.querySelector('#calendarMonthlyGeneration').textContent = totalGeneration.toFixed(1);
        root.querySelector('#calendarMonthlyRevenue').textContent = formatNumber(root, totalRevenue);
        root.querySelector('#calendarAverageGeneration').textContent = records.length ? (totalGeneration / records.length).toFixed(1) : '0.0';
        root.querySelector('#calendarPeakDay').textContent = peak ? new Intl.DateTimeFormat(labels.locale, {month: 'short', day: 'numeric'}).format(new Date(peak.date + 'T00:00:00')) + ' · ' + peak.generation.toFixed(1) + ' MWh' : '-';
        if (state.view === 'month') root.querySelector('#calendarVisibleCount').textContent = labels.daysWithData.replace('{count}', records.length);

        var targetAchievement = totalGeneration / monthlyGenerationTarget * 100;
        var targetStatus = root.querySelector('#calendarTargetStatus');
        var targetProgress = root.querySelector('[role="progressbar"]');
        root.querySelector('#calendarMonthlyTarget').textContent = monthlyGenerationTarget.toLocaleString(labels.locale, {minimumFractionDigits: 1});
        root.querySelector('#calendarTargetActual').textContent = totalGeneration.toFixed(1);
        root.querySelector('#calendarTargetAchievement').textContent = targetAchievement.toFixed(1);
        root.querySelector('#calendarTargetBar').style.width = Math.min(targetAchievement, 100) + '%';
        targetProgress.setAttribute('aria-valuenow', String(Math.min(Math.round(targetAchievement), 100)));
        targetStatus.textContent = targetAchievement >= 100 ? labels.targetAchieved : labels.belowTarget;
        targetStatus.className = targetAchievement >= 100
            ? 'shrink-0 rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700'
            : 'shrink-0 rounded-full bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-700';
        ['sunny', 'cloudy', 'rainy'].forEach(function (key) {
            var capitalized = key.charAt(0).toUpperCase() + key.slice(1);
            root.querySelector('#calendar' + capitalized + 'Ratio').textContent = ratios[key] + '%';
            root.querySelector('#calendar' + capitalized + 'Bar').style.width = ratios[key] + '%';
        });
    }

    function recordStatus(root, record) {
        var labels = messages(root);
        if (!record) return {label: labels.noData, tone: 'text-slate-500', background: 'bg-slate-100', memo: labels.noRecordMemo};
        if (record.weather === 'rainy') return {label: labels.weatherImpact, tone: 'text-blue-700', background: 'bg-blue-50', memo: labels.weatherImpactMemo};
        if (record.generation >= dailyGenerationTarget) return {label: labels.normalTarget, tone: 'text-emerald-700', background: 'bg-emerald-50', memo: labels.normalTargetMemo};
        return {label: labels.inspectionTarget, tone: 'text-amber-700', background: 'bg-amber-50', memo: labels.inspectionTargetMemo};
    }

    function renderMonthView(root, grid, state, dates) {
        var labels = messages(root);
        var todayKey = toDateKey(new Date());
        var selectedKey = toDateKey(state.cursor);
        grid.className = 'grid grid-cols-7 gap-px bg-slate-300';
        grid.innerHTML = dates.map(function (date) {
            var dateKey = toDateKey(date);
            var record = generationRecords.find(function (item) { return item.date === dateKey; });
            var weather = record ? weatherConfig(root)[record.weather] : null;
            var isOutside = date.getMonth() !== state.cursor.getMonth();
            var isSelected = dateKey === selectedKey;
            var cellClass = 'calendar-month-cell group relative flex min-h-28 flex-col bg-white p-2 text-left transition-colors hover:bg-blue-50/60 focus-visible:z-20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand';
            if (isOutside) cellClass += ' bg-slate-50/70 text-slate-300';
            if (isSelected) cellClass += ' z-10 bg-brand/5 ring-2 ring-inset ring-brand';
            var dayColor = date.getDay() === 0 ? 'text-rose-500' : date.getDay() === 6 ? 'text-blue-500' : 'text-slate-600';
            var weatherMarkup = weather ? '<i class="calendar-weather-icon fa-solid ' + weather.icon + ' ' + weather.iconClass + '" aria-label="' + weather.label + '"></i>' : '';
            var recordMarkup = record && !isOutside
                ? '<dl class="calendar-record-detail mt-auto space-y-1 text-[10px]"><div class="flex items-center justify-between gap-1"><dt class="text-slate-400">' + labels.generation + '</dt><dd class="font-bold text-brand">' + record.generation.toFixed(1) + '<span class="calendar-generation-unit"> MWh</span></dd></div><div class="flex items-center justify-between gap-1"><dt class="text-slate-400">' + labels.revenue + '</dt><dd class="font-semibold text-slate-600">₩' + formatNumber(root, record.revenue) + '</dd></div></dl>'
                : '';
            return '<button type="button" class="' + cellClass + '" data-calendar-date="' + dateKey + '" aria-label="' + dateKey + ' ' + labels.recordSelect + '"><span class="flex w-full items-center justify-between"><span class="flex items-center gap-1 text-xs font-bold ' + (isOutside ? 'text-slate-300' : dayColor) + '">' + date.getDate() + (dateKey === todayKey ? '<span class="size-1.5 rounded-full bg-brand"></span>' : '') + '</span>' + weatherMarkup + '</span>' + recordMarkup + '</button>';
        }).join('');
    }

    function renderWeekView(root, grid, state, dates) {
        var messagesForPage = messages(root);
        var selectedKey = toDateKey(state.cursor);
        var weekdayLabels = Array.from({length: 7}, function (_, index) { return new Intl.DateTimeFormat(messagesForPage.locale, {weekday: 'long'}).format(new Date(2026, 0, 4 + index)); });
        var recordCount = 0;
        grid.className = 'grid gap-3 bg-slate-50 p-3 sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-7';
        grid.innerHTML = dates.map(function (date) {
            var dateKey = toDateKey(date);
            var record = generationRecords.find(function (item) { return item.date === dateKey; });
            var weather = record ? weatherConfig(root)[record.weather] : null;
            var status = recordStatus(root, record);
            var selected = dateKey === selectedKey;
            var achievement = record ? Math.round(record.generation / dailyGenerationTarget * 100) : 0;
            if (record) recordCount += 1;
            var content = record
                ? '<div class="mt-4"><p class="text-[11px] text-slate-500">' + messagesForPage.dailyGeneration + '</p><strong class="mt-1 block whitespace-nowrap text-lg text-brand">' + record.generation.toFixed(1) + ' <small class="text-xs">MWh</small></strong><p class="mt-1 whitespace-nowrap text-xs font-bold ' + status.tone + '">' + status.label.replace(' · ', ' • ') + '</p><div class="mt-4"><div class="flex justify-between text-[11px]"><span class="text-slate-500">' + messagesForPage.targetAchievement + '</span><strong>' + achievement + '%</strong></div><div class="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100"><span class="block h-full rounded-full ' + (achievement >= 100 ? 'bg-emerald-500' : 'bg-amber-500') + '" style="width:' + Math.min(achievement, 100) + '%"></span></div></div><p class="mt-auto pt-4 text-xs leading-5 text-slate-500">' + status.memo + '</p></div>'
                : '<div class="mt-4 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-8 text-center"><i class="fa-solid fa-calendar-xmark text-xl text-slate-300" aria-hidden="true"></i><strong class="mt-2 text-xs text-slate-600">' + messagesForPage.generationDataUnavailable + '</strong><span class="mt-1 text-[11px] text-slate-400">' + messagesForPage.noCollectedResults + '</span></div>';
            var weatherMarkup = weather ? '<span class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600"><i class="fa-solid ' + weather.icon + ' ' + weather.iconClass + '" aria-hidden="true"></i>' + weather.label + '</span>' : '<span class="text-xs font-semibold text-slate-400">' + messagesForPage.noWeather + '</span>';
            return '<button type="button" class="flex min-h-64 flex-col rounded-xl border bg-white p-4 text-left transition hover:border-brand/40 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ' + (selected ? 'border-brand ring-1 ring-brand/20' : 'border-slate-200') + '" data-calendar-date="' + dateKey + '" aria-label="' + dateKey + ' ' + messagesForPage.weekRecordSelect + '"><div class="flex items-start justify-between gap-2"><div><span class="text-xs font-bold ' + (date.getDay() === 0 ? 'text-rose-500' : date.getDay() === 6 ? 'text-blue-500' : 'text-slate-500') + '">' + weekdayLabels[date.getDay()] + '</span><strong class="mt-1 block text-base">' + pad(date.getMonth() + 1) + '. ' + pad(date.getDate()) + '</strong></div>' + weatherMarkup + '</div>' + content + '</button>';
        }).join('');
        root.querySelector('#calendarVisibleCount').textContent = messagesForPage.weekView + ' · ' + messagesForPage.daysWithData.replace('{count}', recordCount);
    }

    function renderDayView(root, grid, state) {
        var labels = messages(root);
        var dateKey = toDateKey(state.cursor);
        var record = generationRecords.find(function (item) { return item.date === dateKey; });
        var weather = record ? weatherConfig(root)[record.weather] : null;
        var status = recordStatus(root, record);
        grid.className = 'bg-slate-50 p-3';
        if (!record) {
            grid.innerHTML = '<section class="flex min-h-[30rem] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center" aria-label="' + dateKey + ' ' + labels.dailyNoResults + '"><span class="grid size-14 place-items-center rounded-2xl bg-slate-100 text-2xl text-slate-400"><i class="fa-solid fa-calendar-xmark" aria-hidden="true"></i></span><h2 class="mt-4 text-lg font-black">' + labels.noDailyTitle + '</h2><p class="mt-2 max-w-md text-sm leading-6 text-slate-500">' + labels.noDailyDescription + '</p><span class="mt-4 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">' + labels.status + ': ' + labels.noData + '</span></section>';
            root.querySelector('#calendarVisibleCount').textContent = labels.dayView + ' · ' + labels.noData;
            return;
        }
        var achievement = Math.round(record.generation / dailyGenerationTarget * 100);
        var hourlyRatios = [5, 17, 27, 24, 19, 8];
        var times = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00'];
        var hourlyMarkup = hourlyRatios.map(function (ratio, index) {
            var amount = record.generation * ratio / 100;
            return '<li class="grid grid-cols-[36px_minmax(0,1fr)_58px] items-center gap-2"><span class="text-[11px] font-bold text-slate-500">' + times[index] + '</span><div class="h-2.5 overflow-hidden rounded-full bg-slate-100"><span class="block h-full rounded-full bg-brand" style="width:' + Math.round(ratio / 27 * 100) + '%"></span></div><strong class="text-right text-[11px]">' + amount.toFixed(1) + ' MWh</strong></li>';
        }).join('');
        grid.innerHTML = '<section class="min-h-[30rem] rounded-2xl border border-slate-200 bg-white p-5" aria-label="' + dateKey + ' ' + labels.dailyDetail + '"><header class="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between"><div><p class="text-xs font-bold text-brand">' + labels.selectedDaySummary + '</p><h2 class="mt-1 text-xl font-black">' + new Intl.DateTimeFormat(labels.locale, {year: 'numeric', month: 'long', day: 'numeric'}).format(state.cursor) + '</h2></div><div class="flex items-center gap-2"><span class="inline-flex items-center gap-1.5 rounded-full ' + weather.backgroundClass + ' px-3 py-1.5 text-xs font-bold text-slate-700"><i class="fa-solid ' + weather.icon + ' ' + weather.iconClass + '" aria-hidden="true"></i>' + weather.label + '</span><span class="rounded-full ' + status.background + ' px-3 py-1.5 text-xs font-bold ' + status.tone + '">' + status.label + '</span></div></header><div class="mt-4 grid gap-3 sm:grid-cols-3"><article class="rounded-xl bg-blue-50 p-4"><p class="text-xs font-semibold text-slate-500">' + labels.dailyGeneration + '</p><strong class="mt-1 block text-xl text-brand">' + record.generation.toFixed(1) + ' <small class="text-xs">MWh</small></strong></article><article class="rounded-xl bg-emerald-50 p-4"><p class="text-xs font-semibold text-slate-500">' + labels.targetAchievement + '</p><strong class="mt-1 block text-xl text-emerald-700">' + achievement + '%</strong><p class="mt-1 text-[11px] text-slate-500">' + labels.target + ' ' + dailyGenerationTarget + ' MWh</p></article><article class="rounded-xl bg-amber-50 p-4"><p class="text-xs font-semibold text-slate-500">' + labels.estimatedRevenue + '</p><strong class="mt-1 block text-lg text-amber-700">₩ ' + formatNumber(root, record.revenue) + '</strong></article></div><div class="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(240px,.8fr)]"><article class="rounded-xl border border-slate-200 p-4"><h3 class="text-sm font-bold">' + labels.hourlyBreakdown + '</h3><p class="mt-1 text-xs text-slate-500">' + labels.hourlyDemo + '</p><ul class="mt-4 space-y-3">' + hourlyMarkup + '</ul></article><article class="theme-calendar-operation-note rounded-xl border border-blue-100 bg-blue-50/50 p-4"><h3 class="text-sm font-bold text-brand"><i class="fa-solid fa-clipboard-check mr-1" aria-hidden="true"></i> ' + labels.operationNote + '</h3><p class="mt-3 text-sm leading-6 text-slate-700">' + status.memo + '</p><dl class="mt-4 space-y-2 text-xs"><div class="flex justify-between gap-3"><dt class="text-slate-500">' + labels.operatingStatus + '</dt><dd class="font-bold ' + status.tone + '">' + status.label + '</dd></div><div class="flex justify-between gap-3"><dt class="text-slate-500">' + labels.weatherStatus + '</dt><dd class="font-bold">' + weather.label + '</dd></div></dl></article></div></section>';
        root.querySelector('#calendarVisibleCount').textContent = labels.dayView + ' · ' + labels.hasResults;
    }

    function renderCalendar(root, state) {
        var grid = root.querySelector('#calendarGrid');
        var dates = getVisibleDates(state);
        var labels = messages(root);
        grid.setAttribute('aria-label', formatPeriod(state) + ' ' + labels.recordCalendar);
        if (state.view === 'month') renderMonthView(root, grid, state, dates);
        else if (state.view === 'week') renderWeekView(root, grid, state, dates);
        else renderDayView(root, grid, state);

        root.querySelector('#calendarPeriodLabel').textContent = formatPeriod(state);
        renderWeekdays(root, state);
        renderMonthlySummary(root, state);
        renderSelectedRecord(root, state);
        if (state.view === 'week') {
            var weekCount = dates.filter(function (date) { return generationRecords.some(function (record) { return record.date === toDateKey(date); }); }).length;
            root.querySelector('#calendarVisibleCount').textContent = labels.weekView + ' · ' + labels.daysWithData.replace('{count}', weekCount);
        } else if (state.view === 'day') {
            root.querySelector('#calendarVisibleCount').textContent = labels.dayView + ' · ' + (generationRecords.some(function (record) { return record.date === toDateKey(state.cursor); }) ? labels.hasResults : labels.noData);
        }
    }

    function updateViewButtons(root, state) {
        root.querySelectorAll('.calendar-view-button').forEach(function (button) {
            var active = button.dataset.calendarView === state.view;
            button.setAttribute('aria-pressed', String(active));
            button.classList.toggle('bg-brand', active);
            button.classList.toggle('text-white', active);
            button.classList.toggle('shadow-sm', active);
            button.classList.toggle('text-slate-500', !active);
            button.classList.toggle('hover:text-white', active);
            button.classList.toggle('hover:text-brand', !active);
        });
    }

    window.initializeCalendarPage = function () {
        var root = document.getElementById('calendarPage');
        if (!root || root.dataset.initialized === 'true') return;
        root.dataset.initialized = 'true';

        var initialDate = root.dataset.initialDate.split('-').map(Number);
        var state = {cursor: new Date(initialDate[0], initialDate[1] - 1, initialDate[2]), view: 'month'};

        function refresh() {
            renderCalendar(root, state);
            updateViewButtons(root, state);
        }

        root.querySelector('#calendarTodayButton').addEventListener('click', function () {
            state.cursor = new Date();
            refresh();
        });
        root.querySelector('#calendarPreviousButton').addEventListener('click', function () {
            if (state.view === 'month') state.cursor.setMonth(state.cursor.getMonth() - 1, 1);
            else state.cursor.setDate(state.cursor.getDate() - (state.view === 'week' ? 7 : 1));
            refresh();
        });
        root.querySelector('#calendarNextButton').addEventListener('click', function () {
            if (state.view === 'month') state.cursor.setMonth(state.cursor.getMonth() + 1, 1);
            else state.cursor.setDate(state.cursor.getDate() + (state.view === 'week' ? 7 : 1));
            refresh();
        });
        root.querySelectorAll('.calendar-view-button').forEach(function (button) {
            button.addEventListener('click', function () {
                state.view = button.dataset.calendarView;
                refresh();
            });
        });
        root.querySelector('#calendarGrid').addEventListener('click', function (event) {
            var cell = event.target.closest('[data-calendar-date]');
            if (!cell) return;
            var values = cell.dataset.calendarDate.split('-').map(Number);
            state.cursor = new Date(values[0], values[1] - 1, values[2]);
            refresh();
        });

        refresh();
    };

    document.addEventListener('DOMContentLoaded', window.initializeCalendarPage);
}());
