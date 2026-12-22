const THEME_STORAGE_KEY = 'app_theme';

const THEMES = {
    DARK: 'dark',
    LIGHT: 'light'
};

class ThemeManager {
    constructor({
        storage = globalThis.localStorage,
        document = globalThis.document,
        themes = THEMES
    } = {}) {
        this.storage = storage;
        this.document = document;
        this.themes = themes;
        this.currentTheme = themes.DARK;
    }

    loadSavedTheme() {
        try {
            const savedTheme = this.storage.getItem(THEME_STORAGE_KEY);
            if (savedTheme && Object.values(this.themes).includes(savedTheme)) {
                this.currentTheme = savedTheme;
            }
        } catch (error) {
            console.error('Ошибка загрузки темы:', error);
        }
        return this.currentTheme;
    }

    applyTheme(theme) {
        const isLight = theme === this.themes.LIGHT;
        let linkElement = this.document.getElementById('theme-style');

        if (!linkElement) {
            linkElement = this.document.createElement('link');
            linkElement.id = 'theme-style';
            linkElement.rel = 'stylesheet';
            this.document.head.appendChild(linkElement);
        }

        linkElement.href = isLight ? 'style-light.css' : 'style.css';
        this.document.body.classList.toggle('light-theme', isLight);
        this.document.body.classList.toggle('dark-theme', !isLight);
        this.currentTheme = theme;
        console.log(`🎨 Тема применена: ${theme}`);
    }

    saveTheme(theme) {
        try {
            this.storage.setItem(THEME_STORAGE_KEY, theme);
            this.currentTheme = theme;
            console.log(`💾 Тема сохранена: ${theme}`);
            return true;
        } catch (error) {
            console.error('Ошибка сохранения темы:', error);
            return false;
        }
    }

    getCurrentTheme() {
        return this.currentTheme;
    }

    updateThemeSwitcherUI() {
        const darkOption = this.document.getElementById('theme-dark');
        const lightOption = this.document.getElementById('theme-light');

        if (darkOption && lightOption) {
            darkOption.classList.toggle('active', this.currentTheme === this.themes.DARK);
            lightOption.classList.toggle('active', this.currentTheme === this.themes.LIGHT);
        }
    }

    initialize() {
        this.loadSavedTheme();
        this.applyTheme(this.currentTheme);
    }
}

const themeManager = new ThemeManager();

export { THEMES, ThemeManager, themeManager };
