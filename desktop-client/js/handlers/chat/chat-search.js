import { state } from '../../app.js';
import { messageSearchService } from '../../utils/search/search-core.js';
import { searchNavigationController } from '../../utils/search/search-navigation.js';

class ChatSearchController {
    constructor({
        state: appState = state,
        document = globalThis.document,
        searchMessages: search = (...args) => messageSearchService.searchMessages(...args),
        highlightSearchResults: highlight = (...args) =>
            searchNavigationController.highlightSearchResults(...args),
        clearSearch: clear = (...args) => searchNavigationController.clearSearch(...args),
        setTimeout: schedule = globalThis.setTimeout.bind(globalThis),
        clearTimeout: cancelSchedule = globalThis.clearTimeout.bind(globalThis)
    } = {}) {
        this.state = appState;
        this.document = document;
        this.searchMessages = search;
        this.highlightSearchResults = highlight;
        this.clearSearch = clear;
        this.setTimeout = schedule;
        this.clearTimeout = cancelSchedule;
        this.debounceTimer = null;
        this.isInitialized = false;
    }

    setup() {
        if (this.isInitialized) {
            console.log('setupSearch уже был вызван, пропускаем');
            return;
        }

        const searchInput = this.document.getElementById('search-input');
        const searchBtn = this.document.getElementById('search-btn');
        const closeSearchBtn = this.document.getElementById('close-search-results');

        if (!searchInput || !searchBtn) {
            console.warn('Элементы поиска не найдены');
            return;
        }

        searchBtn.addEventListener('click', () => this.runSearch());

        searchInput.addEventListener('keydown', event => {
            if (event.key === 'Enter') {
                event.preventDefault();
                this.runSearch();
            } else if (event.key === 'Escape') {
                event.preventDefault();
                this.clearSearch();
            }
        });

        searchInput.addEventListener('input', () => {
            if (this.debounceTimer) this.clearTimeout(this.debounceTimer);
            const query = searchInput.value.trim();

            if (query.length >= 2) {
                this.debounceTimer = this.setTimeout(() => this.runSearch(), 400);
            } else if (query.length === 0) {
                this.clearSearch();
            }
        });

        if (closeSearchBtn) {
            closeSearchBtn.addEventListener('click', () => this.clearSearch());
        }

        this.isInitialized = true;
        console.log('✅ Поиск настроен');
    }

    async runSearch() {
        const searchInput = this.document.getElementById('search-input');
        if (!searchInput) return;

        const query = searchInput.value.trim();
        if (!query) {
            this.clearSearch();
            return;
        }

        if (!this.state.currentChat) {
            const panel = this.document.getElementById('search-results-panel');
            const list = this.document.getElementById('search-results-list');
            const chatsList = this.document.getElementById('chats-list');

            if (panel && list) {
                panel.style.display = 'flex';
                if (chatsList) chatsList.style.display = 'none';
                list.innerHTML = `
                    <div class="search-no-results">
                        <div class="no-results-icon">💬</div>
                        <div class="no-results-text">Сначала выберите чат</div>
                        <button class="search-back-button" id="back-from-no-chat">← Назад к списку чатов</button>
                    </div>
                `;
                const backBtn = this.document.getElementById('back-from-no-chat');
                if (backBtn) backBtn.addEventListener('click', () => this.clearSearch());
            }
            return;
        }

        await this.searchMessages(query, this.state.currentChat);
        this.highlightSearchResults();
    }
}

const chatSearchController = new ChatSearchController();

export { ChatSearchController, chatSearchController };
