import { state } from '../app.js';
import { screenManager as defaultScreenManager } from '../ui.js';
import { avatarService } from '../utils/avatarUtils.js';
import { THEMES, themeManager as defaultThemeManager } from '../utils/themeUtils.js';

class ProfileController {
    constructor({
        state: appState = state,
        chatStore = appState.chatStore,
        screenManager = defaultScreenManager,
        document = globalThis.document,
        storage = globalThis.localStorage,
        groupCreationController = null,
        avatarService: avatars = avatarService,
        themeManager = defaultThemeManager,
        alert: showAlert = globalThis.alert.bind(globalThis)
    } = {}) {
        this.state = appState;
        this.chatStore = chatStore;
        this.screenManager = screenManager;
        this.document = document;
        this.storage = storage;
        this.groupCreationController = groupCreationController;
        this.avatarService = avatars;
        this.themeManager = themeManager;
        this.alert = showAlert;
        this.chatLifecycle = null;
    }

    setGroupCreationController(controller) {
        if (!controller || typeof controller.show !== 'function') {
            throw new TypeError('ProfileController requires a group creation controller');
        }
        this.groupCreationController = controller;
    }

    setChatLifecycle(chatLifecycle) {
        if (typeof chatLifecycle?.cleanupForLogout !== 'function') {
            throw new TypeError('ProfileController requires a chat cleanup callback');
        }
        this.chatLifecycle = chatLifecycle;
    }

    setup() {
        console.log('Страница профиля загружена');

        const profileName = this.document.getElementById('profile-name');
        const profileEmail = this.document.getElementById('profile-email');
        const profileAvatar = this.document.getElementById('profile-avatar');

        if (profileName && this.state.currentUser) {
            profileName.textContent = this.state.currentUser.name;
        }
        if (profileEmail && this.state.currentUser) {
            profileEmail.textContent = this.state.currentUser.email;
        }

        this.setupAvatar(profileAvatar);
        this.setupThemeSwitcher();
        this.setupAvatarUpload();
        this.setupNavigation();
        this.setupLogout();
        this.setupCloseButton();
    }

    setupAvatar(profileAvatar) {
        if (!profileAvatar) return;

        if (this.state.userAvatar) {
            profileAvatar.src = this.state.userAvatar;
            return;
        }

        const savedAvatar = this.avatarService.load();
        if (savedAvatar) {
            this.chatStore.setUserAvatar(savedAvatar);
            profileAvatar.src = savedAvatar;
            this.avatarService.updateAll(savedAvatar);
        }
    }

    setupThemeSwitcher() {
        const darkThemeOption = this.document.getElementById('theme-dark');
        const lightThemeOption = this.document.getElementById('theme-light');
        this.themeManager.updateThemeSwitcherUI();

        if (darkThemeOption) {
            const option = this.replaceWithClone(darkThemeOption);
            option.addEventListener('click', event => {
                event.preventDefault();
                this.themeManager.saveTheme(THEMES.DARK);
                this.applyThemeWithoutReload(THEMES.DARK);
                this.themeManager.updateThemeSwitcherUI();
            });
        }

        if (lightThemeOption) {
            const option = this.replaceWithClone(lightThemeOption);
            option.addEventListener('click', event => {
                event.preventDefault();
                this.themeManager.saveTheme(THEMES.LIGHT);
                this.applyThemeWithoutReload(THEMES.LIGHT);
                this.themeManager.updateThemeSwitcherUI();
            });
        }
    }

    setupAvatarUpload() {
        const avatarContainer = this.document.querySelector('.current-avatar');
        const avatarUpload = this.document.getElementById('avatar-upload');
        if (!avatarContainer || !avatarUpload) return;

        const container = this.replaceWithClone(avatarContainer);
        container.addEventListener('click', () => avatarUpload.click());

        avatarUpload.addEventListener('change', async event => {
            const file = event.target.files[0];
            if (!file) return;

            if (file.size > 2 * 1024 * 1024) {
                this.alert('Файл слишком большой. Максимальный размер - 2MB');
                return;
            }
            if (!file.type.startsWith('image/')) {
                this.alert('Пожалуйста, выберите изображение');
                return;
            }

            try {
                const imageData = await this.avatarService.fileToDataURL(file);
                this.chatStore.setUserAvatar(imageData);
                this.avatarService.save(imageData);
                this.avatarService.updateAll(imageData);

                const profileAvatarElement = this.document.getElementById('profile-avatar');
                if (profileAvatarElement) profileAvatarElement.src = imageData;
                console.log('Аватар успешно обновлен');
            } catch (error) {
                console.error('Ошибка загрузки аватара:', error);
                this.alert('Не удалось загрузить изображение');
            }
        });
    }

    setupNavigation() {
        const settingsBtn = this.document.getElementById('settings-btn');
        if (settingsBtn) {
            this.replaceWithClone(settingsBtn).addEventListener('click', () =>
                this.screenManager.show('settings')
            );
        }

        const createGroupBtn = this.document.getElementById('create-group-btn');
        if (createGroupBtn) {
            this.replaceWithClone(createGroupBtn).addEventListener('click', () => {
                if (!this.groupCreationController) {
                    throw new Error('Group creation controller is not configured for ProfileController');
                }
                this.groupCreationController.show();
            });
        }
    }

    setupLogout() {
        const logoutBtn = this.document.getElementById('logout-profile-btn');
        if (!logoutBtn) return;

        this.replaceWithClone(logoutBtn).addEventListener('click', async () => {
            console.log('🚪 Выход из системы через профиль');

            if (!this.chatLifecycle) {
                throw new Error('Chat lifecycle is not configured for ProfileController');
            }
            try {
                await this.chatLifecycle.cleanupForLogout();
            } catch (error) {
                console.error('Не удалось завершить чат перед выходом:', error);
                this.alert('Не удалось корректно завершить чат. Повторите выход.');
                return;
            }

            this.storage.removeItem('token');
            this.storage.removeItem('userData');
            this.storage.removeItem('userAvatar');

            this.state.clearAuthentication();

            await this.screenManager.show('loginRequest');
        });
    }

    setupCloseButton() {
        const closeBtn = this.document.getElementById('close-profile-btn');
        if (!closeBtn) return;

        this.replaceWithClone(closeBtn).addEventListener('click', async () => {
            console.log('🔙 Возврат из профиля в чат');
            await this.screenManager.show('chat');
        });
    }

    applyThemeWithoutReload(theme) {
        const linkElement = this.document.getElementById('theme-style');
        const isLight = theme === THEMES.LIGHT;

        if (linkElement) {
            linkElement.href = isLight ? 'style-light.css' : 'style.css';
        }

        this.document.body.classList.toggle('light-theme', isLight);
        this.document.body.classList.toggle('dark-theme', !isLight);
        console.log(`✅ Тема применена: ${theme}`);
    }

    replaceWithClone(element) {
        const clone = element.cloneNode(true);
        element.parentNode.replaceChild(clone, element);
        return clone;
    }
}

const profileController = new ProfileController();

export { ProfileController, profileController };
