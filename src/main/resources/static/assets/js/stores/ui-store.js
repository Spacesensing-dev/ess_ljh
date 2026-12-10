const submenuPaths = [
    '/plants', '/plants/regional-status', '/plants/compare',
    '/equipment', '/equipment/pv', '/equipment/pcs', '/equipment/bms', '/equipment/power-grid',
    '/equipment/environment', '/equipment/communications',
    '/inverters', '/inverters/realtime', '/inverters/faults',
    '/events', '/events/bms', '/events/pcs',
    '/reports/generation', '/reports/performance', '/reports/ess', '/reports/events'
];

const directPaths = ['/dashboard', '/calendar', '/maintenance', '/emergency', '/settings'];
const applicationPaths = new Set([...submenuPaths, ...directPaths]);
let pendingNavigation;
const loadingPageScripts = new Map();

window.getThemePalette = function () {
    const styles = window.getComputedStyle(document.documentElement);
    const read = name => styles.getPropertyValue(name).trim();
    return {
        background: read('--theme-background'),
        surface: read('--theme-surface'),
        surfaceContainer: read('--theme-surface-container'),
        surfaceElevated: read('--theme-surface-elevated'),
        outline: read('--theme-outline'),
        divider: read('--theme-divider'),
        text: read('--theme-on-surface'),
        textMuted: read('--theme-on-surface-muted'),
        primary: read('--theme-primary')
    };
};

function cloneChartOption(value) {
    if (Array.isArray(value)) return value.map(cloneChartOption);
    if (!value || typeof value !== 'object' || Object.getPrototypeOf(value) !== Object.prototype) return value;
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, cloneChartOption(item)]));
}

window.applyThemeToChartOption = function (sourceOption) {
    const option = cloneChartOption(sourceOption || {});
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        option.animation = false;
    }
    const palette = window.getThemePalette();
    const axes = ['xAxis', 'yAxis', 'radiusAxis', 'angleAxis', 'singleAxis'];
    const asList = value => Array.isArray(value) ? value : value ? [value] : [];

    option.backgroundColor = 'transparent';
    option.textStyle = {...option.textStyle, color: palette.textMuted};
    asList(option.title).forEach(title => {
        title.textStyle = {...title.textStyle, color: palette.text};
        title.subtextStyle = {...title.subtextStyle, color: palette.textMuted};
    });
    asList(option.legend).forEach(legend => {
        legend.textStyle = {...legend.textStyle, color: palette.textMuted};
        legend.pageTextStyle = {...legend.pageTextStyle, color: palette.textMuted};
    });
    asList(option.tooltip).forEach(tooltip => {
        tooltip.backgroundColor = palette.surfaceElevated;
        tooltip.borderColor = palette.outline;
        tooltip.borderWidth = 1;
        tooltip.confine = true;
        tooltip.extraCssText = [
            tooltip.extraCssText,
            'box-sizing:border-box',
            'max-width:min(18rem,calc(100vw - 2rem))',
            'white-space:normal',
            'overflow-wrap:anywhere',
            'word-break:keep-all',
            'line-height:1.45'
        ].filter(Boolean).join(';');
        tooltip.textStyle = {...tooltip.textStyle, color: palette.text};
    });
    axes.forEach(axisName => asList(option[axisName]).forEach(axis => {
        axis.axisLine = {...axis.axisLine, lineStyle: {...axis.axisLine?.lineStyle, color: palette.outline}};
        axis.axisLabel = {...axis.axisLabel, color: palette.textMuted};
        axis.nameTextStyle = {...axis.nameTextStyle, color: palette.textMuted};
        axis.splitLine = {...axis.splitLine, lineStyle: {...axis.splitLine?.lineStyle, color: palette.divider}};
    }));
    asList(option.radar).forEach(radar => {
        radar.axisName = {...radar.axisName, color: palette.textMuted};
        radar.name = {...radar.name, textStyle: {...radar.name?.textStyle, color: palette.textMuted}};
        radar.axisLine = {...radar.axisLine, lineStyle: {...radar.axisLine?.lineStyle, color: palette.outline}};
        radar.splitLine = {...radar.splitLine, lineStyle: {...radar.splitLine?.lineStyle, color: palette.divider}};
        radar.splitArea = {...radar.splitArea, areaStyle: {...radar.splitArea?.areaStyle, color: ['transparent']}};
    });
    asList(option.visualMap).forEach(visualMap => {
        visualMap.textStyle = {...visualMap.textStyle, color: palette.textMuted};
    });
    asList(option.series).forEach(series => {
        if (series?.type === 'pie') {
            series.itemStyle = {...series.itemStyle, borderColor: palette.surface};
        }
        if (series?.label?.show) {
            series.label = {...series.label, color: document.documentElement.classList.contains('dark') ? '#FFFFFF' : palette.text};
        }
        if (series?.showBackground) {
            series.backgroundStyle = {...series.backgroundStyle, color: palette.surfaceContainer};
        }
    });
    asList(option.graphic).forEach(graphic => {
        const children = graphic?.children || [];
        children.forEach((child, index) => {
            if (child?.type !== 'text') return;
            child.style = {...child.style, fill: index === 0 ? palette.text : palette.textMuted};
        });
        if (graphic?.type === 'text') graphic.style = {...graphic.style, fill: palette.textMuted};
    });
    return option;
};

window.initializeChartThemeBridge = function () {
    if (!window.echarts || window.echarts.__essThemeBridgeInstalled) return;
    const originalInit = window.echarts.init.bind(window.echarts);
    const themedCharts = new Set();
    window.echarts.init = function (...args) {
        const chart = originalInit(...args);
        if (chart.__essThemeAware) return chart;
        chart.__essThemeAware = true;
        chart.__essSetOption = chart.setOption.bind(chart);
        chart.setOption = function (option, ...setOptionArgs) {
            return chart.__essSetOption(window.applyThemeToChartOption(option), ...setOptionArgs);
        };
        const originalDispose = chart.dispose.bind(chart);
        chart.dispose = function () {
            themedCharts.delete(chart);
            return originalDispose();
        };
        themedCharts.add(chart);
        return chart;
    };
    window.echarts.__essThemeBridgeInstalled = true;
    window.echarts.__essThemedCharts = themedCharts;
};

document.addEventListener('DOMContentLoaded', window.initializeChartThemeBridge);

window.prepareDonutChartOption = function (element, option) {
    const series = Array.isArray(option?.series) ? option.series : [];
    const donut = series.find(item => item?.type === 'pie' && Array.isArray(item.radius));
    const hasHtmlCenter = element?.parentElement?.querySelector(':scope > .pointer-events-none');
    const requestedCenter = option?.centerLabel;
    if (donut && requestedCenter && element) {
        const center = Array.isArray(donut.center) ? donut.center : ['50%', '50%'];
        const centerX = Number.parseFloat(center[0]) || 50;
        const centerY = Number.parseFloat(center[1]) || 50;
        const palette = window.getThemePalette();
        const mainFontSize = requestedCenter.mainFontSize || 20;
        const mainLineHeight = requestedCenter.mainLineHeight || mainFontSize;
        const subtitleFontSize = requestedCenter.subtitleFontSize || 10;
        const offsetX = Number(requestedCenter.offsetX) || 0;
        const offsetY = Number(requestedCenter.offsetY) || 0;
        delete option.centerLabel;
        element._donutCenterLabel = {centerX, centerY, offsetX, offsetY};
        option.graphic = (option.graphic || []).concat({
            id: 'donut-center-label',
            type: 'group',
            x: Math.round(element.clientWidth * centerX / 100 + offsetX),
            y: Math.round(element.clientHeight * centerY / 100 + offsetY),
            silent: true,
            children: [
                {
                    type: 'text',
                    x: 0,
                    y: 0,
                    style: {text: requestedCenter.value, fill: requestedCenter.color || palette.text, fontSize: mainFontSize, fontWeight: 800, lineHeight: mainLineHeight, textAlign: 'center', textVerticalAlign: 'middle'}
                },
                {
                    type: 'text',
                    x: 0,
                    y: mainLineHeight / 2 + 4,
                    style: {text: requestedCenter.subtitle, fill: requestedCenter.subtitleColor || palette.textMuted, fontSize: subtitleFontSize, textAlign: 'center', textVerticalAlign: 'top'}
                }
            ]
        });
        return option;
    }
    if (!donut || option.title || hasHtmlCenter) return option;

    const total = (donut.data || []).reduce((sum, item) => sum + (Number(item?.value) || 0), 0);
    const center = Array.isArray(donut.center) ? donut.center : ['50%', '50%'];
    const centerY = Number.parseFloat(center[1]) || 50;
    const displayTotal = Number.isInteger(total) ? total.toLocaleString('ko-KR') : total.toLocaleString('ko-KR', {maximumFractionDigits: 1});
    const palette = window.getThemePalette();
    option.title = {text: displayTotal, left: center[0], top: center[1], padding: 0, textAlign: 'center', textVerticalAlign: 'middle', textStyle: {color: palette.text, fontSize: 18, fontWeight: 800, lineHeight: 20}};
    option.graphic = (option.graphic || []).concat({type: 'text', left: center[0], top: (centerY + 9) + '%', silent: true, style: {text: '전체', fill: palette.textMuted, fontSize: 10, textAlign: 'center', textVerticalAlign: 'top'}});
    return option;
};

window.resizeDonutCenterLabel = function (element, chart) {
    const config = element?._donutCenterLabel;
    if (!config || !chart || chart.isDisposed?.()) return;
    chart.setOption({graphic: [{
        id: 'donut-center-label',
        x: Math.round(element.clientWidth * config.centerX / 100 + config.offsetX),
        y: Math.round(element.clientHeight * config.centerY / 100 + config.offsetY)
    }]});
};

document.addEventListener('alpine:init', () => {
    Alpine.store('ui', {
        darkMode: document.documentElement.dataset.theme === 'dark',
        setTheme(theme) {
            const nextTheme = theme === 'dark' ? 'dark' : 'light';
            this.darkMode = nextTheme === 'dark';
            document.documentElement.dataset.theme = nextTheme;
            document.documentElement.classList.toggle('dark', this.darkMode);
            try {
                window.localStorage.setItem('ess-theme', nextTheme);
            } catch (error) {
                // Storage can be unavailable in privacy-restricted contexts.
            }
            window.dispatchEvent(new CustomEvent('themechange', {detail: {theme: nextTheme}}));
        },
        toggleTheme() {
            this.setTheme(this.darkMode ? 'light' : 'dark');
        }
    });
});

window.addEventListener('themechange', event => {
    const uiStore = window.Alpine?.store?.('ui');
    if (uiStore) uiStore.darkMode = event.detail?.theme === 'dark';
    window.initializeChartThemeBridge();
    window.requestAnimationFrame(() => {
        window.echarts?.__essThemedCharts?.forEach(chart => {
            if (chart.isDisposed?.()) return;
            const currentOption = chart.getOption?.();
            if (currentOption) chart.__essSetOption(window.applyThemeToChartOption(currentOption), {notMerge: false, lazyUpdate: false});
            chart.resize?.();
        });
    });
});

function getActiveMenu(pathname) {
    if (pathname.startsWith('/plants')) return 'plant';
    if (pathname.startsWith('/equipment')) return 'equipment';
    if (pathname.startsWith('/inverters')) return 'inverter';
    if (pathname.startsWith('/events')) return 'event';
    if (pathname.startsWith('/reports')) return 'report';
    return null;
}

const compactTableViewport = window.matchMedia('(max-width: 1279px)');
const tableColumnLayouts = new WeakMap();
const compactColumnOrder = ['select', 'id', 'status', 'metric', 'time'];

function updateEquipmentTableColumns() {
    document.querySelectorAll('table:has(th[data-compact-column])').forEach(table => {
        let layout = tableColumnLayouts.get(table);
        if (!layout) {
            const header = table.tHead.rows[0];
            // A grouped phase header in the power meter list spans three individual data cells.
            const fields = Array.from(header.cells).flatMap(cell =>
                Array(cell.colSpan).fill(cell.dataset.compactColumn || cell.dataset.tableField));
            const rows = [];
            for (const row of table.rows) {
                const original = Array.from(row.cells);
                if (row !== header && original.length !== fields.length) continue;
                const priority = new Map();
                original.forEach((cell, index) => {
                    const field = row === header ? cell.dataset.compactColumn : fields[index];
                    if (!field) return;
                    if (row !== header) cell.dataset.tableField = field;
                    if (compactColumnOrder.includes(field)) priority.set(field, cell);
                });
                const first = compactColumnOrder.filter(field => priority.has(field)).map(field => priority.get(field));
                rows.push({row, original, compact: first.concat(original.filter(cell => !first.includes(cell)))});
            }
            layout = {rows, compact: false};
            tableColumnLayouts.set(table, layout);
        }
        if (layout.compact === compactTableViewport.matches) return;
        layout.compact = compactTableViewport.matches;
        const focus = table.contains(document.activeElement) ? document.activeElement : null;
        layout.rows.forEach(({row, original, compact}) => row.append(...(layout.compact ? compact : original)));
        if (focus) focus.focus({preventScroll: true});
    });
}

compactTableViewport.addEventListener('change', updateEquipmentTableColumns);
updateEquipmentTableColumns();

function configureSidebarNavigation() {
    const navigation = document.querySelector('nav[aria-label]');

    if (!navigation) {
        return;
    }

    navigation.querySelectorAll('a[href]').forEach(link => {
        const current = link.pathname === window.location.pathname;
        const activeClass = link.classList.contains('sidebar-submenu-link')
            ? 'sidebar-submenu-link-active' : 'sidebar-link-active';
        link.classList.toggle(activeClass, current);
        if (current) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
    });

    navigation.querySelectorAll('.sidebar-menu-group > .sidebar-link').forEach((link) => {
        link.classList.remove('sidebar-link-active');
    });

    const activeMenu = getActiveMenu(window.location.pathname);
    if (activeMenu) {
        const activeGroup = navigation.querySelector('.sidebar-menu-group[data-menu="' + activeMenu + '"]');
        const activeButton = activeGroup?.querySelector(':scope > .sidebar-link');
        activeButton?.classList.add('sidebar-link-active');

        document.querySelector('[data-active-menu]')?.dispatchEvent(new CustomEvent('sidebar:navigate', {
            bubbles: true,
            detail: { activeMenu }
        }));
    }
}

async function loadPageScripts(documentFragment) {
    const pageStyles = [...documentFragment.querySelectorAll('link[rel="stylesheet"][href]')]
        .map((link) => new URL(link.getAttribute('href'), window.location.origin))
        .filter((url) => url.origin === window.location.origin && url.pathname.startsWith('/assets/vendor/leaflet/'));

    await Promise.all(pageStyles.map((styleUrl) => {
        const isLoaded = [...document.styleSheets].some((sheet) => sheet.href && new URL(sheet.href, window.location.origin).pathname === styleUrl.pathname);
        if (isLoaded) return Promise.resolve();
        return new Promise((resolve, reject) => {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = styleUrl.href;
            link.onload = resolve;
            link.onerror = () => reject(new Error('Page stylesheet could not be loaded'));
            document.head.appendChild(link);
        });
    }));

    const pageScripts = [...documentFragment.querySelectorAll('script[src]')]
        .map((script) => new URL(script.getAttribute('src'), window.location.origin))
        .filter((url) => url.origin === window.location.origin
            && (url.pathname.startsWith('/assets/js/pages/') || url.pathname.startsWith('/assets/vendor/echarts/') || url.pathname.startsWith('/assets/vendor/leaflet/')));

    for (const scriptUrl of pageScripts) {
        if (loadingPageScripts.has(scriptUrl.href)) {
            await loadingPageScripts.get(scriptUrl.href);
            continue;
        }
        const isLoaded = [...document.scripts].some((script) => {
            if (!script.src) return false;
            return new URL(script.src, window.location.origin).pathname === scriptUrl.pathname;
        });

        if (isLoaded) continue;

        const loading = new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = scriptUrl.href;
            script.onload = resolve;
            script.onerror = () => {
                script.remove();
                reject(new Error('Page script could not be loaded'));
            };
            document.head.appendChild(script);
        });
        loadingPageScripts.set(scriptUrl.href, loading);
        try {
            await loading;
        } finally {
            loadingPageScripts.delete(scriptUrl.href);
        }
    }
}

async function navigateWithinApplication(url, replaceHistory = false) {
    const target = new URL(url, window.location.origin);

    if (!applicationPaths.has(target.pathname)) {
        return;
    }

    pendingNavigation?.abort();
    const request = new AbortController();
    pendingNavigation = request;
    window.dispatchEvent(new Event('sidebar:leave'));

    try {
        const response = await fetch(target.href, {
            headers: { 'X-Requested-With': 'XMLHttpRequest' },
            signal: request.signal
        });

        if (!response.ok) {
            throw new Error('Page request failed');
        }

        const documentFragment = new DOMParser().parseFromString(await response.text(), 'text/html');
        const nextMain = documentFragment.querySelector('main');
        const currentMain = document.querySelector('main');

        if (!nextMain || !currentMain) {
            throw new Error('Page content is unavailable');
        }

        await loadPageScripts(documentFragment);
        if (request.signal.aborted) return;
        window.cleanupRegionalLeafletMap?.();
        window.destroyPlantComparison?.();
        window.destroyCombinerAnomalyDrawer?.();
        window.destroyEnvironmentLocationDrawer?.();
        window.destroyEventDatePicker?.();
        window.destroyAppDrawers?.();
        window.destroyEmergencyStopPage?.();
        currentMain.replaceWith(nextMain);
        updateEquipmentTableColumns();
        nextMain.scrollTop = 0;
        document.title = documentFragment.title;
        if (!replaceHistory) {
            history.pushState({}, '', target.href);
        }

        configureSidebarNavigation();
        window.initializeGenerationChart?.();
        if (document.getElementById('plantComparisonPage')) {
            window.initializePlantComparison?.();
        } else {
            window.initializePlantStatusCharts?.();
        }
        window.initializePlantListCharts?.();
        window.initializeEquipmentStatusCharts?.();
        window.initializePvStatusCharts?.();
        window.initializePcsStatusCharts?.();
        window.initializeBmsStatusCharts?.();
        window.initializePowerMeterCharts?.();
        window.initializeEnvironmentCharts?.();
        window.initializeCombinerBoxCharts?.();
        window.initializeCombinerAnomalyDrawer?.();
        window.initializeInverterListCharts?.();
        window.initializeInverterRealtimeCharts?.();
        window.initializeInverterFaultCharts?.();
        window.initializeEventCharts?.();
        window.initializeBmsEventCharts?.();
        window.initializePcsEventCharts?.();
        window.initializeEventListInteractions?.();
        window.initializeAppDrawers?.();
        window.initializeTableActionDrawers?.();
        window.initializeGenerationReportCharts?.();
        window.initializePerformanceReportCharts?.();
        window.initializeEssReportCharts?.();
        window.initializeEventReportCharts?.();
        window.initializeCalendarPage?.();
        window.initializeMaintenanceCharts?.();
        window.initializeSettingsPage?.();
        window.initializeEmergencyStopPage?.();
        window.initializeSecondaryUiInteractions?.();
        window.initializeRegionalStatusInteractions?.();
        window.initializeCombinerSelection?.();
        const anchor = target.hash && document.getElementById(target.hash.slice(1));
        const destination = anchor || nextMain.querySelector('h1') || nextMain;
        destination.tabIndex = -1;
        destination.focus({preventScroll: true});
        if (anchor) anchor.scrollIntoView({block: 'start'});
    } catch (error) {
        if (!request.signal.aborted) window.location.assign(target.href);
    } finally {
        if (pendingNavigation === request) pendingNavigation = null;
    }
}

let chartResizeFrame = null;

function resizeVisiblePageCharts() {
    chartResizeFrame = null;

    if (typeof window.echarts === 'undefined') {
        return;
    }

    document.querySelectorAll('main [_echarts_instance_]').forEach((chartElement) => {
        const chart = window.echarts.getInstanceByDom(chartElement);
        const width = Math.floor(chartElement.clientWidth);

        if (chart && width > 0 && !chart.isDisposed()) {
            chart.resize({ width });
        }
    });
}

function queueVisibleChartResize() {
    if (chartResizeFrame !== null) {
        cancelAnimationFrame(chartResizeFrame);
    }

    chartResizeFrame = requestAnimationFrame(() => {
        chartResizeFrame = requestAnimationFrame(resizeVisiblePageCharts);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    configureSidebarNavigation();
    window.addEventListener('resize', queueVisibleChartResize, { passive: true });

    document.addEventListener('click', (event) => {
        const link = event.target.closest('nav[aria-label] a[href], a[data-plant-shortcut]');

        if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
            return;
        }

        const target = new URL(link.href, window.location.origin);
        if (!applicationPaths.has(target.pathname)) {
            return;
        }

        event.preventDefault();
        navigateWithinApplication(target.href);
    });

    window.addEventListener('popstate', () => {
        navigateWithinApplication(window.location.href, true);
    });
});
