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
let navigationInProgress = false;

window.prepareDonutChartOption = function (element, option) {
    const series = Array.isArray(option?.series) ? option.series : [];
    const donut = series.find(item => item?.type === 'pie' && Array.isArray(item.radius));
    const hasHtmlCenter = element?.parentElement?.querySelector(':scope > .pointer-events-none');
    const requestedCenter = option?.centerLabel;
    if (donut && requestedCenter && element) {
        const center = Array.isArray(donut.center) ? donut.center : ['50%', '50%'];
        const centerX = Number.parseFloat(center[0]) || 50;
        const centerY = Number.parseFloat(center[1]) || 50;
        const mainFontSize = requestedCenter.mainFontSize || 20;
        const mainLineHeight = requestedCenter.mainLineHeight || mainFontSize;
        const subtitleFontSize = requestedCenter.subtitleFontSize || 10;
        delete option.centerLabel;
        element._donutCenterLabel = {centerX, centerY};
        option.graphic = (option.graphic || []).concat({
            id: 'donut-center-label',
            type: 'group',
            x: Math.round(element.clientWidth * centerX / 100),
            y: Math.round(element.clientHeight * centerY / 100),
            silent: true,
            children: [
                {
                    type: 'text',
                    x: 0,
                    y: 0,
                    style: {text: requestedCenter.value, fill: requestedCenter.color || '#0F172A', fontSize: mainFontSize, fontWeight: 800, lineHeight: mainLineHeight, textAlign: 'center', textVerticalAlign: 'middle'}
                },
                {
                    type: 'text',
                    x: 0,
                    y: mainLineHeight / 2 + 4,
                    style: {text: requestedCenter.subtitle, fill: requestedCenter.subtitleColor || '#94A3B8', fontSize: subtitleFontSize, textAlign: 'center', textVerticalAlign: 'top'}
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
    option.title = {text: displayTotal, left: center[0], top: center[1], padding: 0, textAlign: 'center', textVerticalAlign: 'middle', textStyle: {color: '#0F172A', fontSize: 18, fontWeight: 800, lineHeight: 20}};
    option.graphic = (option.graphic || []).concat({type: 'text', left: center[0], top: (centerY + 9) + '%', silent: true, style: {text: '전체', fill: '#94A3B8', fontSize: 10, textAlign: 'center', textVerticalAlign: 'top'}});
    return option;
};

window.resizeDonutCenterLabel = function (element, chart) {
    const config = element?._donutCenterLabel;
    if (!config || !chart || chart.isDisposed?.()) return;
    chart.setOption({graphic: [{id: 'donut-center-label', x: Math.round(element.clientWidth * config.centerX / 100), y: Math.round(element.clientHeight * config.centerY / 100)}]});
};

document.addEventListener('alpine:init', () => {
    Alpine.store('ui', {
        darkMode: false,
        toggleTheme() {
            this.darkMode = !this.darkMode;
            document.documentElement.classList.toggle('dark', this.darkMode);
        }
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

function configureSidebarNavigation() {
    const navigation = document.querySelector('nav[aria-label]');

    if (!navigation) {
        return;
    }

    const submenuLinks = navigation.querySelectorAll('.sidebar-submenu-link');
    submenuLinks.forEach((link, index) => {
        const path = submenuPaths[index];
        if (!path) return;

        link.setAttribute('href', path);
        link.classList.toggle('sidebar-submenu-link-active', path === window.location.pathname);
    });

    const directLinks = navigation.querySelectorAll(':scope > .sidebar-link');
    const directLinkPaths = ['/dashboard', '/calendar', '/maintenance', '/settings', '/emergency'];
    directLinks.forEach((link, index) => {
        const path = directLinkPaths[index];
        if (!path) return;

        link.setAttribute('href', path);
        link.classList.toggle('sidebar-link-active', path === window.location.pathname);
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
        const isLoaded = [...document.scripts].some((script) => {
            if (!script.src) return false;
            return new URL(script.src, window.location.origin).pathname === scriptUrl.pathname;
        });

        if (isLoaded) continue;

        await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = scriptUrl.href;
            script.onload = resolve;
            script.onerror = () => reject(new Error('Page script could not be loaded'));
            document.head.appendChild(script);
        });
    }
}

async function navigateWithinApplication(url, replaceHistory = false) {
    const target = new URL(url, window.location.origin);

    if (!applicationPaths.has(target.pathname) || navigationInProgress) {
        return;
    }

    navigationInProgress = true;

    try {
        const response = await fetch(target.href, {
            headers: { 'X-Requested-With': 'XMLHttpRequest' }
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
        window.cleanupRegionalLeafletMap?.();
        window.destroyPlantComparison?.();
        window.destroyCombinerAnomalyDrawer?.();
        window.destroyEnvironmentLocationDrawer?.();
        window.destroyEventDatePicker?.();
        window.destroyAppDrawers?.();
        window.destroyEmergencyStopPage?.();
        currentMain.replaceWith(nextMain);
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
    } catch (error) {
        window.location.assign(target.href);
    } finally {
        navigationInProgress = false;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    configureSidebarNavigation();

    document.addEventListener('click', (event) => {
        const link = event.target.closest('nav[aria-label] a[href]');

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
