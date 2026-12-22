// js/utils/confirmModal.js
// Стилизованное модальное окно подтверждения (в стиле мессенджера).
// Не требует правок в style.css — все стили инжектятся автоматически.

const STYLE_ID = 'confirm-modal-styles';

class ConfirmModalService {
    constructor({
        document = globalThis.document,
        requestAnimationFrame: scheduleFrame = callback => globalThis.requestAnimationFrame(callback),
        setTimeout: schedule = globalThis.setTimeout.bind(globalThis)
    } = {}) {
        this.document = document;
        this.requestAnimationFrame = scheduleFrame;
        this.setTimeout = schedule;
    }

    injectStyles() {
        if (this.document.getElementById(STYLE_ID)) return;

        const style = this.document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
        .confirm-modal-overlay {
            position: fixed;
            inset: 0;
            background: rgba(20, 16, 40, 0.45);
            backdrop-filter: blur(4px);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
            opacity: 0;
            transition: opacity 0.18s ease;
        }
        .confirm-modal-overlay.confirm-modal-visible {
            opacity: 1;
        }

        .confirm-modal-box {
            background: var(--bg-secondary, #ffffff);
            color: var(--text-color, #1a1a2e);
            width: min(460px, 90vw);
            border-radius: 18px;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.25);
            padding: 24px 26px 20px;
            transform: translateY(8px) scale(0.97);
            transition: transform 0.2s ease;
            font-family: inherit;
        }
        .confirm-modal-overlay.confirm-modal-visible .confirm-modal-box {
            transform: translateY(0) scale(1);
        }

        .confirm-modal-header {
            display: flex;
            align-items: center;
            gap: 12px;
            margin-bottom: 14px;
        }

        .confirm-modal-icon {
            flex-shrink: 0;
            width: 38px;
            height: 38px;
            border-radius: 50%;
            background: linear-gradient(135deg, #b892ff 0%, #8f6dff 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 20px;
            color: #fff;
        }

        .confirm-modal-title {
            margin: 0;
            font-size: 1.08rem;
            font-weight: 600;
            line-height: 1.25;
        }

        .confirm-modal-message {
            margin: 0 0 6px;
            font-size: 0.95rem;
            line-height: 1.55;
            color: var(--text-color, #1a1a2e);
            opacity: 0.92;
            white-space: pre-line;
        }

        .confirm-modal-footer {
            display: flex;
            justify-content: flex-end;
            gap: 10px;
            margin-top: 22px;
        }

        .confirm-modal-btn {
            border: none;
            border-radius: 12px;
            padding: 10px 20px;
            font-size: 0.92rem;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.15s ease;
            font-family: inherit;
        }

        .confirm-modal-btn-cancel {
            background: rgba(124, 92, 255, 0.12);
            color: #6f55e0;
        }
        .confirm-modal-btn-cancel:hover {
            background: rgba(124, 92, 255, 0.2);
        }

        .confirm-modal-btn-ok {
            background: linear-gradient(135deg, #a88bff 0%, #8b6cff 100%);
            color: #fff;
            box-shadow: 0 6px 16px rgba(139, 108, 255, 0.35);
        }
        .confirm-modal-btn-ok:hover {
            filter: brightness(1.05);
            box-shadow: 0 8px 20px rgba(139, 108, 255, 0.45);
        }
        `;
        this.document.head.appendChild(style);
    }

    /**
     * Показывает стилизованное модальное окно подтверждения.
     * Возвращает Promise<boolean>: true — пользователь нажал "ОК", false — отмена.
     */
    show({
        title = 'Подтверждение',
        message = '',
        confirmText = 'ОК',
        cancelText = 'Отмена',
        icon = '✍️'
    } = {}) {
        this.injectStyles();

        return new Promise(resolve => {
            const existing = this.document.getElementById('custom-confirm-modal');
            if (existing) existing.remove();

            const overlay = this.document.createElement('div');
            overlay.id = 'custom-confirm-modal';
            overlay.className = 'confirm-modal-overlay';
            overlay.innerHTML = `
            <div class="confirm-modal-box" role="dialog" aria-modal="true">
                <div class="confirm-modal-header">
                    <div class="confirm-modal-icon">${icon}</div>
                    <h3 class="confirm-modal-title"></h3>
                </div>
                <p class="confirm-modal-message"></p>
                <div class="confirm-modal-footer">
                    <button class="confirm-modal-btn confirm-modal-btn-cancel"></button>
                    <button class="confirm-modal-btn confirm-modal-btn-ok"></button>
                </div>
            </div>
            `;

            overlay.querySelector('.confirm-modal-title').textContent = title;
            overlay.querySelector('.confirm-modal-message').textContent = message;
            overlay.querySelector('.confirm-modal-btn-cancel').textContent = cancelText;
            overlay.querySelector('.confirm-modal-btn-ok').textContent = confirmText;

            this.document.body.appendChild(overlay);

            this.requestAnimationFrame(() => {
                overlay.classList.add('confirm-modal-visible');
            });

            let closed = false;
            const close = result => {
                if (closed) return;
                closed = true;
                overlay.classList.remove('confirm-modal-visible');
                this.document.removeEventListener('keydown', onKey);
                this.setTimeout(() => {
                    overlay.remove();
                    resolve(result);
                }, 180);
            };

            const onKey = event => {
                if (event.key === 'Escape') close(false);
                if (event.key === 'Enter') close(true);
            };

            overlay.querySelector('.confirm-modal-btn-ok').addEventListener('click', () => close(true));
            overlay.querySelector('.confirm-modal-btn-cancel').addEventListener('click', () => close(false));
            overlay.addEventListener('click', event => {
                if (event.target === overlay) close(false);
            });
            this.document.addEventListener('keydown', onKey);
        });
    }
}

const confirmModalService = new ConfirmModalService();

export { ConfirmModalService, confirmModalService };