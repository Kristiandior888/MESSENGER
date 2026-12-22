const DEFAULT_SETTINGS = {
    fontSize: 14,
    soundNotifications: true,
    popupNotifications: true,
    showTime: true,
    compactMode: false
};

class SettingsManager {
    constructor({
        storage = globalThis.localStorage,
        document = globalThis.document,
        defaults = DEFAULT_SETTINGS
    } = {}) {
        this.storage = storage;
        this.document = document;
        this.defaults = defaults;
        this.pendingSettings = { ...defaults };
    }

    load() {
        try {
            const saved = this.storage.getItem('app_settings');
            if (saved) {
                const parsed = JSON.parse(saved);
                this.pendingSettings = { ...this.defaults, ...parsed };
                return { ...this.pendingSettings };
            }
        } catch (error) {
            console.error('Ошибка загрузки настроек:', error);
        }

        this.pendingSettings = { ...this.defaults };
        return { ...this.defaults };
    }

    save(settings) {
        try {
            this.storage.setItem('app_settings', JSON.stringify(settings));
            console.log('Настройки сохранены:', settings);
            return true;
        } catch (error) {
            console.error('Ошибка сохранения настроек:', error);
            return false;
        }
    }

    applyFontSize(size) {
        const scale = size / 14;
        this.document.documentElement.style.setProperty('--font-scale', scale);
        console.log(`Размер шрифта: ${size}px → --font-scale: ${scale.toFixed(3)}`);
    }

    applyCompactMode(enabled) {
        this.document.body.classList.toggle('compact-mode', enabled);
        console.log(`Компактный режим: ${enabled ? 'включён' : 'выключен'}`);
    }

    applyShowTime(enabled) {
        this.document.body.classList.toggle('hide-time', !enabled);
        console.log(`Показ времени: ${enabled ? 'вкл' : 'выкл'}`);
    }

    applyPending() {
        this.applyFontSize(this.pendingSettings.fontSize);
        this.applyCompactMode(this.pendingSettings.compactMode);
        this.applyShowTime(this.pendingSettings.showTime);
        this.save(this.pendingSettings);
        console.log('Все настройки применены:', this.pendingSettings);
    }

    getPending() {
        return { ...this.pendingSettings };
    }

    updatePending(newSettings) {
        this.pendingSettings = { ...this.pendingSettings, ...newSettings };
    }

    applyAll() {
        const settings = this.load();
        this.applyFontSize(settings.fontSize);
        this.applyCompactMode(settings.compactMode);
        this.applyShowTime(settings.showTime);
        return settings;
    }
}

const settingsManager = new SettingsManager();

export { DEFAULT_SETTINGS, SettingsManager, settingsManager };
