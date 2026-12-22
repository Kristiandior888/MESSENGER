const SCREEN_DEFINITIONS = {
    loginRequest: { id: 'screen-login-request', page: 'pages/login-request.html' },
    loginVerify: { id: 'screen-login-verify', page: 'pages/login-verify.html' },
    chat: { id: 'screen-chat', page: 'pages/chat.html' },
    profile: { id: 'screen-profile', page: 'pages/profile.html' },
    settings: { id: 'screen-settings', page: 'pages/settings.html' }
};

const SCREEN_HANDLERS = {
    chat: async () => {
        const { chatController } = await import('./handlers/chat/index.js');
        await chatController.setup();
    },
    loginRequest: async () => {
        const { loginRequestController } = await import('./handlers/loginRequestHandlers.js');
        loginRequestController.setup();
    },
    loginVerify: async () => {
        const { loginVerifyController } = await import('./handlers/loginVerifyHandlers.js');
        loginVerifyController.setup();
    },
    profile: async () => {
        const { profileController } = await import('./handlers/profileHandlers.js');
        profileController.setup();
    },
    settings: async () => {
        const { settingsController } = await import('./handlers/settingsHandlers.js');
        settingsController.setup();
    }
};

class ScreenManager {
    constructor({
        document = globalThis.document,
        loadPage = page => globalThis.window.require('electron').ipcRenderer.invoke('screens:load', page)
    } = {}) {
        this.document = document;
        this.pageLoader = loadPage;
        this.screens = Object.fromEntries(
            Object.keys(SCREEN_DEFINITIONS).map(name => [name, null])
        );
        this.isInitialized = false;
    }

    async loadPage(url) {
        return this.pageLoader(url);
    }

    async initialize() {
        if (this.isInitialized) return;

        console.log('Инициализация всех экранов...');

        const content = this.document.getElementById('content');
        if (!content) return;

        const names = Object.keys(SCREEN_DEFINITIONS);
        const pages = await Promise.all(
            names.map(name => this.loadPage(SCREEN_DEFINITIONS[name].page))
        );

        names.forEach((name, index) => {
            const screen = this.document.createElement('div');
            screen.id = SCREEN_DEFINITIONS[name].id;
            screen.className = 'screen';
            screen.innerHTML = pages[index];
            this.screens[name] = screen;
            content.appendChild(screen);
        });

        this.hideAll();
        this.isInitialized = true;
        console.log('✅ Все экраны инициализированы');
    }

    hideAll() {
        Object.values(this.screens).forEach(screen => {
            if (screen) screen.style.display = 'none';
        });
    }

    async show(name) {
        console.log('📺 Показ экрана:', name);

        if (!this.isInitialized) {
            await this.initialize();
        }

        this.hideAll();

        const screen = this.screens[name];
        if (!screen) {
            console.error('❌ Экран не найден:', name);
            return;
        }

        screen.style.display = 'block';
        await SCREEN_HANDLERS[name]?.();
    }

    get(name) {
        return this.screens[name];
    }
}

const screenManager = new ScreenManager();

export { ScreenManager, screenManager };
