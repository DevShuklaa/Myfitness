const App = {
    currentPage: 'dashboard',

    init() {
        this.bindNavigation();
        this.bindSettings();
        this.handleRoute();
        window.addEventListener('hashchange', () => this.handleRoute());
    },

    bindNavigation() {
        document.querySelectorAll('.nav-item[data-page]').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const page = item.dataset.page;
                window.location.hash = `#${page}`;
            });
        });
    },

    bindSettings() {
        document.getElementById('settings-btn').addEventListener('click', () => {
            const modal = document.getElementById('settings-modal');
            modal.classList.add('active');
            const keyInput = document.getElementById('groq-api-key');
            keyInput.value = Storage.getApiKey();
        });

        document.getElementById('close-settings').addEventListener('click', () => {
            document.getElementById('settings-modal').classList.remove('active');
        });

        document.getElementById('settings-modal').addEventListener('click', (e) => {
            if (e.target === document.getElementById('settings-modal')) {
                document.getElementById('settings-modal').classList.remove('active');
            }
        });

        document.getElementById('save-api-key').addEventListener('click', () => {
            const key = document.getElementById('groq-api-key').value.trim();
            Storage.saveApiKey(key);
            document.getElementById('settings-modal').classList.remove('active');
            this.showToast(key ? 'API key saved! ✓' : 'API key removed.', key ? 'success' : 'info');
        });
    },

    handleRoute() {
        const hash = window.location.hash.replace('#', '') || 'dashboard';
        this.navigateTo(hash);
    },

    navigateTo(page) {
        this.currentPage = page;

        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

        const pageEl = document.getElementById(`page-${page}`);
        const navEl = document.querySelector(`.nav-item[data-page="${page}"]`);

        if (pageEl) pageEl.classList.add('active');
        if (navEl) navEl.classList.add('active');

        switch (page) {
            case 'dashboard': DashboardModule.render(); break;
            case 'plan': PlanModule.render(); break;
            case 'workout': WorkoutModule.render(); break;
            case 'stats': StatsModule.render(); break;
            case 'calories': CaloriesModule.render(); break;
            case 'profile': ProfileModule.render(); break;
            case 'ai': AIModule.render(); break;
        }
    },

    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;

        const icons = { success: '✓', error: '✕', info: 'ℹ' };
        toast.innerHTML = `<span style="font-weight:700;">${icons[type] || 'ℹ'}</span> ${message}`;
        container.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(50px)';
            toast.style.transition = 'all 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
};

document.addEventListener('DOMContentLoaded', () => App.init());
