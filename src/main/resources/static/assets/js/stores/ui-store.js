const submenuPaths = [
    '/plants', '/plants/regional-status', '/plants/compare',
    '/equipment', '/equipment/pv', '/equipment/pcs', '/equipment/ess', '/equipment/power-grid',
    '/equipment/environment', '/equipment/communications',
    '/inverters', '/inverters/realtime', '/inverters/faults',
    '/events', '/events/bms', '/events/pcs',
    '/reports/generation', '/reports/performance', '/reports/ess', '/reports/events'
];

const directPaths = ['/dashboard', '/calendar', '/maintenance', '/settings'];
const applicationPaths = new Set([...submenuPaths, ...directPaths]);
let navigationInProgress = false;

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
    const directLinkPaths = ['/dashboard', '/calendar', '/maintenance', '/settings'];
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
    const pageScripts = [...documentFragment.querySelectorAll('script[src]')]
        .map((script) => new URL(script.getAttribute('src'), window.location.origin))
        .filter((url) => url.origin === window.location.origin
            && (url.pathname.startsWith('/assets/js/pages/') || url.pathname.startsWith('/assets/vendor/echarts/')));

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
        currentMain.replaceWith(nextMain);
        nextMain.scrollTop = 0;
        document.title = documentFragment.title;

        if (!replaceHistory) {
            history.pushState({}, '', target.href);
        }

        configureSidebarNavigation();
        window.initializeGenerationChart?.();
        window.initializePlantStatusCharts?.();
        window.initializeEquipmentStatusCharts?.();
        window.initializePvStatusCharts?.();
        window.initializePcsStatusCharts?.();
        window.initializeBmsStatusCharts?.();
        window.initializePowerMeterCharts?.();
        window.initializeEnvironmentCharts?.();
        window.initializeCombinerBoxCharts?.();
        window.initializeInverterListCharts?.();
        window.initializeInverterRealtimeCharts?.();
        window.initializeInverterFaultCharts?.();
        window.initializeEventCharts?.();
        window.initializeBmsEventCharts?.();
        window.initializePcsEventCharts?.();
        window.initializeGenerationReportCharts?.();
        window.initializePerformanceReportCharts?.();
        window.initializeEssReportCharts?.();
        window.initializeEventReportCharts?.();
        window.initializeCalendarPage?.();
        window.initializeMaintenanceCharts?.();
        window.initializeSettingsPage?.();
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
