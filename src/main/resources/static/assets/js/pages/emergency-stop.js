(function () {
    'use strict';

    let abortController = null;
    let restoreFocusTarget = null;
    let backgroundStates = [];
    let requestTimer = null;

    function activeDialog(root) {
        return Array.from(root.querySelectorAll('[data-emergency-dialog]')).find(dialog => !dialog.hidden) || null;
    }

    function setBackgroundDisabled(root, disabled) {
        const targets = [
            root.querySelector('[data-emergency-page-content]'),
            document.querySelector('aside[x-ref="sidebar"]'),
            document.querySelector('header.site-header')
        ].filter(Boolean);

        if (disabled) {
            backgroundStates = targets.map(element => ({element, inert: element.inert, ariaHidden: element.getAttribute('aria-hidden')}));
            targets.forEach(element => {
                element.inert = true;
                element.setAttribute('aria-hidden', 'true');
            });
            return;
        }

        backgroundStates.forEach(({element, inert, ariaHidden}) => {
            element.inert = inert;
            if (ariaHidden === null) element.removeAttribute('aria-hidden');
            else element.setAttribute('aria-hidden', ariaHidden);
        });
        backgroundStates = [];
    }

    function closeDialog(root, restoreFocus = true) {
        if (requestTimer !== null) {
            window.clearTimeout(requestTimer);
            requestTimer = null;
        }
        root.querySelectorAll('[data-emergency-dialog]').forEach(dialog => { dialog.hidden = true; });
        document.body.classList.remove('overflow-hidden');
        setBackgroundDisabled(root, false);
        root.querySelector('#emergencyFinalAcknowledgement').checked = false;
        root.querySelector('#executeEmergencyStop').disabled = true;
        if (restoreFocus) restoreFocusTarget?.focus();
        restoreFocusTarget = null;
    }

    function openDialog(root, trigger) {
        const dialog = root.querySelector('#emergencyStopDialog');
        restoreFocusTarget = trigger;
        dialog.hidden = false;
        document.body.classList.add('overflow-hidden');
        setBackgroundDisabled(root, true);
        window.requestAnimationFrame(() => root.querySelector('#emergencyFinalAcknowledgement').focus());
    }

    function appendHistory(root) {
        const history = root.querySelector('.data-table-body');
        const row = document.createElement('tr');
        const labels = root.dataset;
        const values = [labels.justNow, 'Company A / Plant A', labels.simulation, 'Noah', labels.demoComplete];
        values.forEach((value, index) => {
            const cell = document.createElement('td');
            cell.className = index === 0 ? 'px-3 py-3 font-mono text-slate-500' : 'font-semibold';
            if (index === values.length - 1) {
                const badge = document.createElement('span');
                badge.className = 'rounded-full bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-700';
                badge.textContent = value;
                cell.appendChild(badge);
            } else {
                cell.textContent = value;
            }
            row.appendChild(cell);
        });
        history.prepend(row);
        while (history.rows.length > 5) history.deleteRow(-1);
    }

    function renderStatus(root) {
        const status = root.querySelector('[data-operating-status]');
        status.textContent = root.dataset.riskDetected;
        status.className = 'inline-flex h-7 items-center rounded-full bg-rose-100 px-3 text-xs font-bold text-rose-700';
    }

    function showProgress(root) {
        root.querySelector('#emergencyStopDialog').hidden = true;
        root.querySelector('#emergencyFinalAcknowledgement').checked = false;
        root.querySelector('#executeEmergencyStop').disabled = true;
        const progressDialog = root.querySelector('#emergencyProgressDialog');
        progressDialog.hidden = false;
        window.requestAnimationFrame(() => progressDialog.querySelector('[data-progress-panel]').focus());
        requestTimer = window.setTimeout(() => {
            requestTimer = null;
            progressDialog.hidden = true;
            appendHistory(root);
            const successDialog = root.querySelector('#emergencySuccessDialog');
            successDialog.hidden = false;
            window.requestAnimationFrame(() => successDialog.querySelector('[data-close-emergency-success]').focus());
        }, 1600);
    }

    function trapFocus(root, event) {
        const dialog = activeDialog(root);
        if (!dialog) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            if (dialog.id === 'emergencyProgressDialog') return;
            closeDialog(root);
            return;
        }
        if (event.key !== 'Tab') return;
        const focusable = Array.from(dialog.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [href]'));
        if (!focusable.length) {
            event.preventDefault();
            return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }

    window.destroyEmergencyStopPage = function () {
        abortController?.abort();
        abortController = null;
        const root = document.getElementById('emergencyStopPage');
        if (root) closeDialog(root, false);
        document.body.classList.remove('overflow-hidden');
        backgroundStates.forEach(({element, inert, ariaHidden}) => {
            element.inert = inert;
            if (ariaHidden === null) element.removeAttribute('aria-hidden');
            else element.setAttribute('aria-hidden', ariaHidden);
        });
        backgroundStates = [];
    };

    window.initializeEmergencyStopPage = function () {
        window.destroyEmergencyStopPage();
        if (window.location.pathname !== '/emergency') return;
        const root = document.getElementById('emergencyStopPage');
        if (!root) return;
        abortController = new AbortController();
        const options = {signal: abortController.signal};
        const acknowledgement = root.querySelector('#emergencyFinalAcknowledgement');
        const executeButton = root.querySelector('#executeEmergencyStop');

        root.querySelector('#startEmergencyStop').addEventListener('click', event => openDialog(root, event.currentTarget), options);
        root.querySelectorAll('[data-close-emergency-dialog]').forEach(button => button.addEventListener('click', () => closeDialog(root), options));
        acknowledgement.addEventListener('change', () => { executeButton.disabled = !acknowledgement.checked; }, options);
        executeButton.addEventListener('click', () => showProgress(root), options);
        root.querySelector('[data-close-emergency-success]').addEventListener('click', () => closeDialog(root), options);
        document.addEventListener('keydown', event => trapFocus(root, event), options);

        renderStatus(root);
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', window.initializeEmergencyStopPage, {once: true});
    } else {
        window.initializeEmergencyStopPage();
    }
})();
