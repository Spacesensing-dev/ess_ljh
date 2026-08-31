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

    var weatherConfig = {
        sunny: {label: '맑음', icon: 'fa-sun', iconClass: 'text-orange-400', backgroundClass: 'bg-orange-50'},
        cloudy: {label: '흐림', icon: 'fa-cloud', iconClass: 'text-slate-400', backgroundClass: 'bg-slate-100'},
        rainy: {label: '비', icon: 'fa-cloud-showers-heavy', iconClass: 'text-blue-400', backgroundClass: 'bg-blue-50'}
    };

    var monthlyGenerationTarget = 3650;

    function pad(value) {
        return String(value).padStart(2, '0');
    }

    function toDateKey(date) {
        return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
    }

    function formatNumber(value) {
        return Math.round(value).toLocaleString('ko-KR');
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
        var labels = ['일', '월', '화', '수', '목', '금', '토'];
        header.className = state.view === 'day'
            ? 'grid grid-cols-1 border-b border-slate-300 bg-slate-50 text-center text-xs font-bold text-slate-500'
            : 'grid grid-cols-7 divide-x divide-slate-200 border-b border-slate-300 bg-slate-50 text-center text-xs font-bold text-slate-500';
        header.innerHTML = (state.view === 'day' ? [labels[state.cursor.getDay()]] : labels).map(function (label, index) {
            var color = state.view !== 'day' && index === 0 ? ' text-rose-500' : state.view !== 'day' && index === 6 ? ' text-blue-500' : '';
            return '<div class="py-3' + color + '">' + label + '</div>';
        }).join('');
    }

    function renderSelectedRecord(root, state) {
        var dateKey = toDateKey(state.cursor);
        var record = generationRecords.find(function (item) { return item.date === dateKey; });
        root.querySelector('#calendarSelectedDate').textContent = state.cursor.getFullYear() + '년 ' + (state.cursor.getMonth() + 1) + '월 ' + state.cursor.getDate() + '일';

        var weather = weatherConfig[record?.weather] || {label: '데이터 없음', icon: 'fa-minus', iconClass: 'text-slate-400', backgroundClass: 'bg-slate-100'};
        var iconBox = root.querySelector('#calendarSelectedWeatherIcon');
        iconBox.className = 'grid size-10 place-items-center rounded-xl text-xl ' + weather.iconClass + ' ' + weather.backgroundClass;
        iconBox.innerHTML = '<i class="fa-solid ' + weather.icon + '" aria-hidden="true"></i>';
        root.querySelector('#calendarSelectedWeather').textContent = weather.label;
        root.querySelector('#calendarSelectedGeneration').textContent = record ? record.generation.toFixed(1) : '-';
        root.querySelector('#calendarSelectedRevenue').textContent = record ? formatNumber(record.revenue) : '-';

        var performance = root.querySelector('#calendarSelectedPerformance');
        if (!record) {
            performance.textContent = '데이터 없음';
            performance.className = 'font-bold text-slate-400';
        } else if (record.generation >= 120) {
            performance.textContent = '목표 이상';
            performance.className = 'font-bold text-emerald-600';
        } else {
            performance.textContent = '목표 미달';
            performance.className = 'font-bold text-amber-600';
        }
    }

    function renderMonthlySummary(root, state) {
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

        root.querySelector('#calendarMonthlyGeneration').textContent = totalGeneration.toFixed(1);
        root.querySelector('#calendarMonthlyRevenue').textContent = formatNumber(totalRevenue);
        root.querySelector('#calendarAverageGeneration').textContent = records.length ? (totalGeneration / records.length).toFixed(1) : '0.0';
        root.querySelector('#calendarPeakDay').textContent = peak ? Number(peak.date.slice(-2)) + '일 · ' + peak.generation.toFixed(1) + ' MWh' : '-';
        root.querySelector('#calendarVisibleCount').textContent = records.length + '일 데이터';

        var targetAchievement = totalGeneration / monthlyGenerationTarget * 100;
        var targetStatus = root.querySelector('#calendarTargetStatus');
        var targetProgress = root.querySelector('[aria-label="월간 발전 목표 달성률"]');
        root.querySelector('#calendarMonthlyTarget').textContent = monthlyGenerationTarget.toLocaleString('ko-KR', {minimumFractionDigits: 1});
        root.querySelector('#calendarTargetActual').textContent = totalGeneration.toFixed(1);
        root.querySelector('#calendarTargetAchievement').textContent = targetAchievement.toFixed(1);
        root.querySelector('#calendarTargetBar').style.width = Math.min(targetAchievement, 100) + '%';
        targetProgress.setAttribute('aria-valuenow', String(Math.min(Math.round(targetAchievement), 100)));
        targetStatus.textContent = targetAchievement >= 100 ? '목표 달성' : '목표 미달';
        targetStatus.className = targetAchievement >= 100
            ? 'shrink-0 rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700'
            : 'shrink-0 rounded-full bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-700';
        ['sunny', 'cloudy', 'rainy'].forEach(function (key) {
            var capitalized = key.charAt(0).toUpperCase() + key.slice(1);
            root.querySelector('#calendar' + capitalized + 'Ratio').textContent = ratios[key] + '%';
            root.querySelector('#calendar' + capitalized + 'Bar').style.width = ratios[key] + '%';
        });
    }

    function renderCalendar(root, state) {
        var grid = root.querySelector('#calendarGrid');
        var dates = getVisibleDates(state);
        var todayKey = toDateKey(new Date());
        var selectedKey = toDateKey(state.cursor);

        grid.className = state.view === 'day' ? 'grid grid-cols-1 bg-slate-300' : 'grid grid-cols-7 gap-px bg-slate-300';
        grid.setAttribute('aria-label', formatPeriod(state) + ' 발전 실적 달력');
        grid.innerHTML = dates.map(function (date) {
            var dateKey = toDateKey(date);
            var record = generationRecords.find(function (item) { return item.date === dateKey; });
            var weather = record ? weatherConfig[record.weather] : null;
            var isOutside = state.view === 'month' && date.getMonth() !== state.cursor.getMonth();
            var isSelected = dateKey === selectedKey;
            var minimumHeight = state.view === 'month' ? 'min-h-28' : state.view === 'week' ? 'min-h-72' : 'min-h-96';
            var cellClass = 'group relative flex flex-col bg-white p-2 text-left transition-colors hover:bg-blue-50/60 focus-visible:z-20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand ' + minimumHeight;
            if (isOutside) cellClass += ' bg-slate-50/70 text-slate-300';
            if (isSelected) cellClass += ' z-10 bg-brand/5 ring-2 ring-inset ring-brand';
            var dayColor = date.getDay() === 0 ? 'text-rose-500' : date.getDay() === 6 ? 'text-blue-500' : 'text-slate-600';
            var weatherMarkup = weather ? '<i class="fa-solid ' + weather.icon + ' ' + weather.iconClass + '" aria-label="' + weather.label + '"></i>' : '';
            var recordMarkup = record && !isOutside
                ? '<dl class="mt-auto space-y-1 text-[10px]"><div class="flex items-center justify-between gap-1"><dt class="text-slate-400">발전</dt><dd class="font-bold text-brand">' + record.generation.toFixed(1) + ' MWh</dd></div><div class="flex items-center justify-between gap-1"><dt class="text-slate-400">금액</dt><dd class="font-semibold text-slate-600">₩' + formatNumber(record.revenue) + '</dd></div></dl>'
                : '';
            return '<button type="button" class="' + cellClass + '" data-calendar-date="' + dateKey + '" aria-label="' + dateKey + ' 발전 실적 선택"><span class="flex w-full items-center justify-between"><span class="flex items-center gap-1 text-xs font-bold ' + (isOutside ? 'text-slate-300' : dayColor) + '">' + date.getDate() + (dateKey === todayKey ? '<span class="size-1.5 rounded-full bg-brand"></span>' : '') + '</span>' + weatherMarkup + '</span>' + recordMarkup + '</button>';
        }).join('');

        root.querySelector('#calendarPeriodLabel').textContent = formatPeriod(state);
        renderWeekdays(root, state);
        renderMonthlySummary(root, state);
        renderSelectedRecord(root, state);
    }

    function updateViewButtons(root, state) {
        root.querySelectorAll('.calendar-view-button').forEach(function (button) {
            var active = button.dataset.calendarView === state.view;
            button.setAttribute('aria-pressed', String(active));
            button.classList.toggle('bg-brand', active);
            button.classList.toggle('text-white', active);
            button.classList.toggle('shadow-sm', active);
            button.classList.toggle('text-slate-500', !active);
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
