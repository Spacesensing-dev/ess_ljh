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

        root.querySelectorAll('.password-visibility-button').forEach(function (button) {
            button.addEventListener('click', function () {
                var input = root.querySelector('#' + button.dataset.passwordTarget);
                if (!input) return;
                var visible = input.type === 'text';
                input.type = visible ? 'password' : 'text';
                button.setAttribute('aria-label', visible ? '비밀번호 표시' : '비밀번호 숨기기');
                button.querySelector('i')?.classList.toggle('fa-eye', visible);
                button.querySelector('i')?.classList.toggle('fa-eye-slash', !visible);
            });
        });

        root.querySelectorAll('input[type="checkbox"]').forEach(function (checkbox) {
            checkbox.addEventListener('change', function () {
                var status = checkbox.closest('label')?.querySelector('[data-toggle-status]');
                if (!status) return;
                status.textContent = checkbox.checked ? '활성' : '비활성';
                status.classList.toggle('text-emerald-600', checkbox.checked);
                status.classList.toggle('text-slate-400', !checkbox.checked);
            });
        });

        root.querySelectorAll('.settings-save-button').forEach(function (button) {
            button.addEventListener('click', function () {
                showToast(root, '화면 미리보기에 설정을 반영했습니다. 서버 저장은 연동 예정입니다.');
            });
        });

        root.querySelector('#passwordChangeButton')?.addEventListener('click', function () {
            var current = root.querySelector('#currentPassword').value;
            var next = root.querySelector('#newPassword').value;
            var confirm = root.querySelector('#confirmPassword').value;
            if (!current || next.length < 8 || next !== confirm) {
                showToast(root, '현재 비밀번호와 8자 이상의 일치하는 새 비밀번호를 확인해 주세요.', 'danger');
                return;
            }
            showToast(root, '비밀번호 형식을 확인했습니다. 실제 변경 API는 연동 예정입니다.');
        });
    };

    document.addEventListener('DOMContentLoaded', window.initializeSettingsPage);
}());
