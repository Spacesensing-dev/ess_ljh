(function () {
    'use strict';

    if (window.AppDrawer?.isSharedManager) {
        window.initializeAppDrawers?.();
        return;
    }

    var activeDrawer = null;

    function focusable(panel) {
        return Array.from(panel.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
            .filter(function (element) { return element.getClientRects().length > 0; });
    }

    function backgroundElements(root) {
        var main = root.closest('main');
        return [document.querySelector('body > .flex > header'), document.querySelector('aside')]
            .concat(main ? Array.from(main.children).filter(function (child) { return child !== root; }) : [])
            .filter(Boolean);
    }

    function disableBackground(state) {
        state.background = backgroundElements(state.root).map(function (element) {
            var previous = {element: element, inert: element.inert, ariaHidden: element.getAttribute('aria-hidden')};
            element.inert = true;
            element.setAttribute('aria-hidden', 'true');
            return previous;
        });
    }

    function restoreBackground(state) {
        (state.background || []).forEach(function (previous) {
            previous.element.inert = previous.inert;
            if (previous.ariaHidden === null) previous.element.removeAttribute('aria-hidden');
            else previous.element.setAttribute('aria-hidden', previous.ariaHidden);
        });
        state.background = [];
    }

    function stateFor(root) {
        if (!root._appDrawerState) {
            root._appDrawerState = {root: root, panel: root.querySelector('[data-drawer-panel]'), backdrop: root.querySelector('[data-drawer-backdrop]'), trigger: null, background: [], timer: null, open: false, bodyHadOverflow: false};
        }
        return root._appDrawerState;
    }

    function close(root, restoreFocus, immediate) {
        if (!root) return;
        var state = stateFor(root);
        if (!state.open) return;
        state.open = false;
        window.clearTimeout(state.timer);
        root.setAttribute('aria-hidden', 'true');
        state.backdrop.classList.add('opacity-0');
        state.panel.classList.add('translate-x-full');
        restoreBackground(state);
        if (!state.bodyHadOverflow) document.body.classList.remove('overflow-hidden');
        if (state.trigger) state.trigger.setAttribute('aria-expanded', 'false');
        var trigger = state.trigger;
        state.timer = window.setTimeout(function () {
            root.classList.add('invisible', 'pointer-events-none');
            if (restoreFocus && trigger?.isConnected) trigger.focus();
        }, immediate || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 300);
        state.trigger = null;
        if (activeDrawer === root) activeDrawer = null;
        root.dispatchEvent(new CustomEvent('appdrawer:closed'));
    }

    function open(root, trigger) {
        if (!root) return;
        if (activeDrawer && activeDrawer !== root) close(activeDrawer, false, true);
        var event = new CustomEvent('appdrawer:beforeopen', {cancelable: true, detail: {trigger: trigger}});
        if (!root.dispatchEvent(event)) return;
        var state = stateFor(root);
        window.clearTimeout(state.timer);
        if (state.trigger && state.trigger !== trigger) state.trigger.setAttribute('aria-expanded', 'false');
        state.trigger = trigger || null;
        if (trigger) trigger.setAttribute('aria-expanded', 'true');
        root.classList.remove('invisible', 'pointer-events-none');
        root.setAttribute('aria-hidden', 'false');
        if (!state.open) {
            state.bodyHadOverflow = document.body.classList.contains('overflow-hidden');
            document.body.classList.add('overflow-hidden');
            disableBackground(state);
        }
        state.open = true;
        activeDrawer = root;
        window.requestAnimationFrame(function () {
            state.backdrop.classList.remove('opacity-0');
            state.panel.classList.remove('translate-x-full');
            (focusable(state.panel)[0] || state.panel).focus();
        });
    }

    function handleClick(event) {
        var trigger = event.target.closest('[data-drawer-target]');
        if (trigger) {
            open(document.getElementById(trigger.dataset.drawerTarget), trigger);
            return;
        }
        var root = event.target.closest('[data-app-drawer]');
        if (root && event.target.closest('[data-drawer-close], [data-drawer-backdrop]')) close(root, true, false);
    }

    function handleKeydown(event) {
        if (!activeDrawer) return;
        var state = stateFor(activeDrawer);
        if (event.key === 'Escape') {
            event.preventDefault();
            close(activeDrawer, true, false);
            return;
        }
        if (event.key !== 'Tab') return;
        var items = focusable(state.panel);
        if (!items.length) {
            event.preventDefault();
            state.panel.focus();
            return;
        }
        var first = items[0];
        var last = items[items.length - 1];
        if (event.shiftKey && (document.activeElement === first || document.activeElement === state.panel)) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }

    window.AppDrawer = {
        isSharedManager: true,
        open: function (id, trigger) { open(document.getElementById(id), trigger); },
        close: function (id, restoreFocus) { close(document.getElementById(id), restoreFocus !== false, false); }
    };
    window.initializeAppDrawers = function () {
        if (window.__appDrawerEventsBound) return;
        window.__appDrawerEventsBound = true;
        document.addEventListener('click', handleClick);
        document.addEventListener('keydown', handleKeydown);
    };
    window.destroyAppDrawers = function () {
        document.querySelectorAll('[data-app-drawer]').forEach(function (root) { close(root, false, true); });
    };
    document.addEventListener('DOMContentLoaded', window.initializeAppDrawers);
}());
