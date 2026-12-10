(function () {
    var toastTimer;

    function showToast(root, message, tone) {
        var toast = root.querySelector('#settingsToast');
        if (!toast) return;
        window.clearTimeout(toastTimer);
        toast.textContent = message;
        toast.classList.toggle('bg-rose-600', tone === 'danger');
        toast.classList.toggle('bg-slate-900', tone !== 'danger');
        toast.classList.remove('translate-y-3', 'opacity-0');
        toastTimer = window.setTimeout(function () {
            toast.classList.add('translate-y-3', 'opacity-0');
        }, 2600);
    }

    window.initializeSettingsPage = function () {
        var root = document.getElementById('settingsPage');
        if (!root || root.dataset.initialized === 'true') return;
        root.dataset.initialized = 'true';
        var labels = root.dataset;

        root.querySelectorAll('.password-visibility-button').forEach(function (button) {
            button.addEventListener('click', function () {
                var input = root.querySelector('#' + button.dataset.passwordTarget);
                if (!input) return;
                var visible = input.type === 'text';
                input.type = visible ? 'password' : 'text';
                button.setAttribute('aria-label', visible ? labels.passwordShow : labels.passwordHide);
                button.querySelector('i')?.classList.toggle('fa-eye', visible);
                button.querySelector('i')?.classList.toggle('fa-eye-slash', !visible);
            });
        });

        root.querySelectorAll('input[role="switch"]').forEach(function (checkbox) {
            checkbox.addEventListener('change', function () {
                var status = checkbox.closest('label')?.querySelector('[data-toggle-status]');
                if (!status) return;
                status.textContent = checkbox.checked ? labels.enabled : labels.disabled;
                status.classList.toggle('text-brand', checkbox.checked);
                status.classList.toggle('text-slate-400', !checkbox.checked);
                if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                    status.animate([{opacity: 0.5}, {opacity: 1}], {duration: 140, easing: 'ease-out'});
                }
            });
        });

        root.querySelectorAll('.settings-save-button').forEach(function (button) {
            button.addEventListener('click', function () {
                showToast(root, labels.savePreview);
            });
        });

        root.querySelector('#passwordChangeButton')?.addEventListener('click', function () {
            var current = root.querySelector('#currentPassword').value;
            var next = root.querySelector('#newPassword').value;
            var confirm = root.querySelector('#confirmPassword').value;
            if (!current || next.length < 8 || next !== confirm) {
                showToast(root, labels.passwordInvalid, 'danger');
                return;
            }
            showToast(root, labels.passwordValid);
        });
    };

    document.addEventListener('DOMContentLoaded', window.initializeSettingsPage);
}());
