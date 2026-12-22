import { emojiPickerService } from '../../utils/emojiUtils.js';

class EmojiPanelController {
    constructor({
        document = globalThis.document,
        window = globalThis.window,
        emojiPickerService: emojiService = emojiPickerService
    } = {}) {
        this.document = document;
        this.window = window;
        this.emojiPickerService = emojiService;
        this.isInitialized = false;
    }

    positionPanel(emojiBtn, emojiPanel) {
        const buttonRect = emojiBtn.getBoundingClientRect();
        const panelWidth = emojiPanel.offsetWidth || 320;
        const panelHeight = emojiPanel.offsetHeight || 360;
        const windowWidth = this.window.innerWidth;
        const windowHeight = this.window.innerHeight;

        let bottom = windowHeight - buttonRect.top + 8;
        let right = windowWidth - buttonRect.right;

        if (right + panelWidth > windowWidth - 10) {
            right = windowWidth - panelWidth - 10;
        }
        if (right < 10) right = 10;

        if (bottom + panelHeight > windowHeight - 10) {
            bottom = 10;
        }

        emojiPanel.style.bottom = bottom + 'px';
        emojiPanel.style.right = right + 'px';
        emojiPanel.style.top = 'auto';
        emojiPanel.style.left = 'auto';
    }

    setup() {
        if (this.isInitialized) {
            console.log('setupEmojiPanel уже был вызван, пропускаем');
            return;
        }

        const emojiBtn = this.document.getElementById('emoji-btn');
        const emojiPanel = this.document.getElementById('emoji-panel');
        const emojiContainer = this.document.getElementById('emoji-container');
        const categoryBtns = this.document.querySelectorAll('.emoji-category');

        if (!emojiBtn || !emojiPanel || !emojiContainer) {
            console.warn('Элементы панели эмодзи не найдены');
            return;
        }

        emojiBtn.addEventListener('click', event => {
            event.stopPropagation();
            const isVisible = emojiPanel.style.display === 'flex';

            if (isVisible) {
                emojiPanel.style.display = 'none';
            } else {
                emojiPanel.style.display = 'flex';
                this.positionPanel(emojiBtn, emojiPanel);
                const activeCategory = emojiPanel.querySelector('.emoji-category.active');
                const category = activeCategory?.dataset.category || 'recent';
                this.emojiPickerService.renderEmojiPanel(emojiContainer, category);
            }
        });

        categoryBtns.forEach(button => {
            button.addEventListener('click', () => {
                categoryBtns.forEach(item => item.classList.remove('active'));
                button.classList.add('active');
                this.emojiPickerService.renderEmojiPanel(emojiContainer, button.dataset.category);
            });
        });

        this.document.addEventListener('click', event => {
            if (emojiPanel.style.display !== 'flex') return;
            if (emojiPanel.contains(event.target)) return;
            if (emojiBtn.contains(event.target)) return;
            emojiPanel.style.display = 'none';
        });

        this.document.addEventListener('contextmenu', () => {
            if (emojiPanel.style.display === 'flex') {
                emojiPanel.style.display = 'none';
            }
        });

        this.document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && emojiPanel.style.display === 'flex') {
                emojiPanel.style.display = 'none';
            }
        });

        const messages = this.document.getElementById('messages');
        if (messages) {
            messages.addEventListener('scroll', () => {
                if (emojiPanel.style.display === 'flex') {
                    this.positionPanel(emojiBtn, emojiPanel);
                }
            }, { passive: true });
        }

        this.window.addEventListener('resize', () => {
            if (emojiPanel.style.display === 'flex') {
                this.positionPanel(emojiBtn, emojiPanel);
            }
        });

        this.isInitialized = true;
        console.log('✅ Панель эмодзи настроена');
    }
}

const emojiPanelController = new EmojiPanelController();

export { EmojiPanelController, emojiPanelController };
