document.addEventListener('alpine:init', () => {
    Alpine.store('ui', {
        darkMode: false,
        toggleTheme() {
            this.darkMode = !this.darkMode;
            document.documentElement.classList.toggle('dark', this.darkMode);
        }
    });
});
