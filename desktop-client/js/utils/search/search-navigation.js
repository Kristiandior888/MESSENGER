import { state } from '../../app.js';
import { searchState } from './search-state.js';
import { searchResultsRenderer } from './search-render.js';

class SearchNavigationController {
    constructor({
        state: appState = state,
        searchState: currentSearchState = searchState,
        document = globalThis.document,
        renderSearchResults: render = (...args) => searchResultsRenderer.render(...args),
        messageStreamController = null,
        setTimeout: schedule = globalThis.setTimeout.bind(globalThis)
    } = {}) {
        this.state = appState;
        this.searchState = currentSearchState;
        this.document = document;
        this.renderSearchResults = render;
        this.messageStreamController = messageStreamController;
        this.setTimeout = schedule;
    }

    setMessageStreamController(messageStreamController) {
        this.messageStreamController = messageStreamController;
    }

    highlightSearchResults() {
        this.document.querySelectorAll('.message.highlight, .message.current-result')
            .forEach(element => element.classList.remove('highlight', 'current-result'));

        if (this.searchState.results.length === 0) return;

        this.searchState.results.forEach((result, index) => {
            const element = this.document.querySelector(
                `.message[data-message-id="${result.message.id}"]`
            );
            if (!element) return;

            element.classList.add('highlight');
            if (index === this.searchState.currentIndex) {
                element.classList.add('current-result');
            }
        });

        this.scrollToCurrentResult();
    }

    scrollToCurrentResult() {
        if (
            this.searchState.currentIndex < 0 ||
            this.searchState.currentIndex >= this.searchState.results.length
        ) {
            return;
        }

        const result = this.searchState.results[this.searchState.currentIndex];
        const element = this.document.querySelector(
            `.message[data-message-id="${result.message.id}"]`
        );
        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }

    async scrollToResultInChat(message) {
        let element = this.document.querySelector(`.message[data-message-id="${message.id}"]`);

        if (!element) {
            try {
                if (!this.messageStreamController) {
                    throw new Error('MessageStreamController не настроен для SearchNavigationController');
                }
                await this.messageStreamController.loadMessagesFromServer(this.state.currentChat);
                element = this.document.querySelector(`.message[data-message-id="${message.id}"]`);
            } catch (error) {
                console.warn('Не удалось подгрузить сообщение:', error);
            }
        }

        if (!element) {
            console.warn('Сообщение не найдено в DOM:', message.id);
            return;
        }

        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        element.classList.add('highlight-flash');
        this.setTimeout(() => element.classList.remove('highlight-flash'), 1500);
    }

    nextResult() {
        if (this.searchState.results.length === 0) return false;
        this.searchState.currentIndex =
            (this.searchState.currentIndex + 1) % this.searchState.results.length;
        this.highlightSearchResults();
        this.renderSearchResults();
        this.scrollToCurrentResult();
        return true;
    }

    prevResult() {
        if (this.searchState.results.length === 0) return false;
        this.searchState.currentIndex =
            (this.searchState.currentIndex - 1 + this.searchState.results.length) %
            this.searchState.results.length;
        this.highlightSearchResults();
        this.renderSearchResults();
        this.scrollToCurrentResult();
        return true;
    }

    clearSearch() {
        this.searchState.reset();
        this.document.querySelectorAll(
            '.message.highlight, .message.current-result, .message.highlight-flash'
        ).forEach(element => element.classList.remove('highlight', 'current-result', 'highlight-flash'));

        const panel = this.document.getElementById('search-results-panel');
        const chatsList = this.document.getElementById('chats-list');
        if (panel) panel.style.display = 'none';
        if (chatsList) chatsList.style.display = 'block';

        const searchInput = this.document.getElementById('search-input');
        if (searchInput) searchInput.value = '';
    }
}

const searchNavigationController = new SearchNavigationController();

export { SearchNavigationController, searchNavigationController };
