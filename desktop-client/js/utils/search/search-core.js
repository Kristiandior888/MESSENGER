import { state } from '../../app.js';
import { grpcServiceProvider } from '../../handlers/chat/grpc-init.js';
import { searchState } from './search-state.js';
import { searchResultsRenderer } from './search-render.js';
import { searchNavigationController } from './search-navigation.js';

class MessageSearchService {
    constructor({
        state: appState = state,
        searchState: currentSearchState = searchState,
        grpcServiceProvider: grpcProvider = grpcServiceProvider,
        renderSearchResults: render = (...args) => searchResultsRenderer.render(...args),
        highlightSearchResults: highlight = (...args) =>
            searchNavigationController.highlightSearchResults(...args),
        clearSearch: clear = (...args) => searchNavigationController.clearSearch(...args)
    } = {}) {
        this.state = appState;
        this.searchState = currentSearchState;
        this.grpcServiceProvider = grpcProvider;
        this.renderSearchResults = render;
        this.highlightSearchResults = highlight;
        this.clearSearch = clear;
        this.pageSize = 50;
        this.maxPages = 200;
    }

    async searchMessages(query, chatId) {
        if (!query || !query.trim()) {
            await this.clearSearch();
            return [];
        }

        const targetChatId = chatId || this.state.currentChat;
        if (!targetChatId) {
            console.warn('Поиск невозможен: чат не выбран');
            return [];
        }

        const normalizedQuery = query.trim().toLowerCase();
        const searchState = this.searchState;

        if (searchState.query === query && searchState.chatId === targetChatId && searchState.results.length > 0) {
            return searchState.results;
        }

        searchState.query = query;
        searchState.chatId = targetChatId;
        searchState.results = [];
        searchState.currentIndex = -1;
        searchState.isSearching = true;
        searchState.totalScanned = 0;
        searchState.reachedEnd = false;
        this.renderSearchResults(true);

        try {
            const { service } = await this.grpcServiceProvider.getService();
            let cursor = '';
            let pageCount = 0;
            let previousCursor = null;

            while (!searchState.reachedEnd && pageCount < this.maxPages) {
                let response;
                try {
                    response = await service.getMessages(targetChatId, this.pageSize, cursor);
                } catch (error) {
                    console.error('Ошибка загрузки страницы сообщений:', error);
                    searchState.reachedEnd = true;
                    break;
                }

                const messages = response?.messages || [];
                const nextCursor = response?.next_cursor || '';
                searchState.totalScanned += messages.length;

                messages.sort((first, second) =>
                    (Number(first.timestamp) || 0) - (Number(second.timestamp) || 0)
                );

                for (const message of messages) {
                    const match = this.matchMessage(message, normalizedQuery);
                    if (match) {
                        searchState.results.push({
                            message,
                            matchType: match.type,
                            matchedField: match.field
                        });
                    }
                }

                if (searchState.results.length > 0) {
                    searchState.currentIndex = 0;
                    this.renderSearchResults();
                }

                if (messages.length === 0) {
                    searchState.reachedEnd = true;
                    break;
                }
                if (messages.length < this.pageSize) {
                    searchState.reachedEnd = true;
                    break;
                }
                if (!nextCursor) {
                    searchState.reachedEnd = true;
                    break;
                }
                if (nextCursor === cursor || nextCursor === previousCursor) {
                    searchState.reachedEnd = true;
                    break;
                }

                previousCursor = cursor;
                cursor = nextCursor;
                pageCount++;
            }

            if (pageCount >= this.maxPages) {
                console.warn('Поиск остановлен: достигнут лимит страниц');
                searchState.reachedEnd = true;
            }

            searchState.results.sort(
                (first, second) =>
                    (Number(second.message.timestamp) || 0) - (Number(first.message.timestamp) || 0)
            );

            searchState.currentIndex = searchState.results.length > 0 ? 0 : -1;
            this.renderSearchResults();
            this.highlightSearchResults();
            return searchState.results;
        } catch (error) {
            console.error('❌ Ошибка поиска:', error);
            searchState.reachedEnd = true;
            this.renderSearchResults();
            return [];
        } finally {
            searchState.isSearching = false;
            this.renderSearchResults();
        }
    }

    matchMessage(message, query) {
        if (message.text && message.text.toLowerCase().includes(query)) {
            return { type: 'text', field: message.text };
        }
        if (message.text) {
            const fileMatch = message.text.match(/📎\s*([^\s]+)/);
            if (fileMatch && fileMatch[1].toLowerCase().includes(query)) {
                return { type: 'file', field: fileMatch[1] };
            }
        }
        if (message.file_name && message.file_name.toLowerCase().includes(query)) {
            return { type: 'file', field: message.file_name };
        }
        return null;
    }
}

const messageSearchService = new MessageSearchService();

export { MessageSearchService, messageSearchService };
