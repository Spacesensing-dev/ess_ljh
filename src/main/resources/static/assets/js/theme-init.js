(function () {
    'use strict';

    var STORAGE_KEY = 'ess-theme';
    var theme = 'light';

    try {
        theme = window.localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
    } catch (error) {
        theme = 'light';
    }

    function applyTheme(nextTheme, persist) {
        theme = nextTheme === 'dark' ? 'dark' : 'light';
        document.documentElement.dataset.theme = theme;
        document.documentElement.classList.toggle('dark', theme === 'dark');
        if (persist) {
            try {
                window.localStorage.setItem(STORAGE_KEY, theme);
            } catch (error) {
                // Storage can be unavailable in privacy-restricted contexts.
            }
        }
    }

    function syncControls() {
        var isDark = theme === 'dark';
        document.querySelectorAll('[data-theme-toggle]').forEach(function (button) {
            var label = isDark
                ? (button.dataset.themeLightLabel || '라이트 모드로 전환')
                : (button.dataset.themeDarkLabel || '다크 모드로 전환');
            button.setAttribute('aria-label', label);
            button.setAttribute('aria-pressed', String(isDark));
            button.title = label;
            var lightIcon = button.querySelector('[data-theme-icon-light]');
            var darkIcon = button.querySelector('[data-theme-icon-dark]');
            if (lightIcon) {
                lightIcon.hidden = isDark;
                lightIcon.classList.toggle('hidden', isDark);
            }
            if (darkIcon) {
                darkIcon.hidden = !isDark;
                darkIcon.classList.toggle('hidden', !isDark);
            }
        });
    }

    applyTheme(theme, false);

    if (!window.__essThemeControllerInitialized) {
        window.__essThemeControllerInitialized = true;
        document.addEventListener('click', function (event) {
            var button = event.target.closest('[data-theme-toggle]');
            if (!button) return;
            applyTheme(theme === 'dark' ? 'light' : 'dark', true);
            syncControls();
            window.dispatchEvent(new CustomEvent('themechange', {detail: {theme: theme}}));
        });
        window.addEventListener('themechange', function (event) {
            applyTheme(event.detail?.theme, false);
            syncControls();
        });
        window.addEventListener('storage', function (event) {
            if (event.key !== STORAGE_KEY || !event.newValue) return;
            applyTheme(event.newValue, false);
            syncControls();
            window.dispatchEvent(new CustomEvent('themechange', {detail: {theme: theme}}));
        });
        document.addEventListener('DOMContentLoaded', syncControls, {once: true});
    }
}());
