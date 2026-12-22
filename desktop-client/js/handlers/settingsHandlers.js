import { screenManager as defaultScreenManager } from '../ui.js';
import { settingsManager as defaultSettingsManager } from '../utils/settingsUtils.js';
import { chatListController } from './groups/index.js';
import { notificationService } from '../utils/notificationUtils.js';

class SettingsController {
    constructor({
        document = globalThis.document,
        screenManager = defaultScreenManager,
        settingsManager = defaultSettingsManager,
        chatListController: chats = chatListController,
        notificationService: notifications = notificationService,
        setTimeout: schedule = globalThis.setTimeout.bind(globalThis)
    } = {}) {
        this.document = document;
        this.screenManager = screenManager;
        this.settingsManager = settingsManager;
        this.chatListController = chats;
        this.notificationService = notifications;
        this.setTimeout = schedule;
        this.isApplying = false;
    }

    setup() {
        console.log('Страница настроек загружена');

        const settings = this.settingsManager.load();
        const fontSizeValue = this.document.getElementById('font-size-value');
        const decreaseBtn = this.document.getElementById('font-size-decrease');
        const increaseBtn = this.document.getElementById('font-size-increase');
        const previewBlock = this.document.querySelector('.font-preview');

        if (fontSizeValue) {
            fontSizeValue.textContent = settings.fontSize + 'px';
        }
        if (previewBlock) {
            previewBlock.style.fontSize = settings.fontSize + 'px';
        }

        if (decreaseBtn) {
            const button = this.replaceWithClone(decreaseBtn);
            button.addEventListener('click', () => {
                const currentSize = parseInt(fontSizeValue.textContent);
                const newSize = Math.max(12, currentSize - 1);
                fontSizeValue.textContent = newSize + 'px';

                if (previewBlock) {
                    previewBlock.style.fontSize = newSize + 'px';
                }

                this.settingsManager.updatePending({ fontSize: newSize });
            });
        }

        if (increaseBtn) {
            const button = this.replaceWithClone(increaseBtn);
            button.addEventListener('click', () => {
                const currentSize = parseInt(fontSizeValue.textContent);
                const newSize = Math.min(20, currentSize + 1);
                fontSizeValue.textContent = newSize + 'px';

                if (previewBlock) {
                    previewBlock.style.fontSize = newSize + 'px';
                }

                this.settingsManager.updatePending({ fontSize: newSize });
            });
        }

        this.setupCheckbox('sound-notifications', settings.soundNotifications, 'soundNotifications');
        this.setupCheckbox('popup-notifications', settings.popupNotifications, 'popupNotifications');
        this.setupCheckbox('show-time', settings.showTime, 'showTime');
        this.setupCheckbox('compact-mode', settings.compactMode, 'compactMode');
        this.setupApplyButton();
        this.setupCloseButton();
    }

    setupCheckbox(id, value, setting) {
        const checkbox = this.document.getElementById(id);
        if (!checkbox) return;

        const input = this.replaceWithClone(checkbox);
        input.checked = value;
        input.addEventListener('change', event => {
            this.settingsManager.updatePending({ [setting]: event.target.checked });
        });
    }

    setupApplyButton() {
        const applyBtn = this.document.getElementById('apply-settings-btn');
        if (!applyBtn) return;

        const button = this.replaceWithClone(applyBtn);
        button.addEventListener('click', async () => {
            if (this.isApplying) return;
            this.isApplying = true;

            console.log('Применяем настройки...');
            this.settingsManager.applyPending();
            this.notificationService.showNotification('Настройки успешно применены!');
            await this.chatListController.updateChatsList();

            this.setTimeout(() => {
                this.screenManager.show('profile');
                this.isApplying = false;
            }, 1000);
        });
    }

    setupCloseButton() {
        const closeBtn = this.document.getElementById('close-settings-btn');
        if (!closeBtn) return;

        const button = this.replaceWithClone(closeBtn);
        button.addEventListener('click', () => this.screenManager.show('profile'));
    }

    replaceWithClone(element) {
        const clone = element.cloneNode(true);
        element.parentNode.replaceChild(clone, element);
        return clone;
    }
}

const settingsController = new SettingsController();

export { SettingsController, settingsController };
