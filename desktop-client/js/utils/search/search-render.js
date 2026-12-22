import { state } from '../../app.js';
import { formatMessageTime, formatDateSeparator, getDateKey } from '../dateUtils.js';
import { searchState } from './search-state.js';
import { searchNavigationController } from './search-navigation.js';

class SearchResultsRenderer {
    constructor({
        state: appState = state,
        searchState: currentSearchState = searchState,
        document = globalThis.document,
        formatMessageTime: formatTime = formatMessageTime,
        formatDateSeparator: formatDate = formatDateSeparator,
        getDateKey: dateKey = getDateKey,
        clearSearch: clear = (...args) => searchNavigationController.clearSearch(...args),
        highlightSearchResults: highlight = (...args) =>
            searchNavigationController.highlightSearchResults(...args),
        scrollToResultInChat: scrollToResult = (...args) =>
            searchNavigationController.scrollToResultInChat(...args)
    } = {}) {
        this.state = appState;
        this.searchState = currentSearchState;
        this.document = document;
        this.formatMessageTime = formatTime;
        this.formatDateSeparator = formatDate;
        this.getDateKey = dateKey;
        this.clearSearch = clear;
        this.highlightSearchResults = highlight;
        this.scrollToResultInChat = scrollToResult;
    }

    render(showLoading = false) {
        const panel = this.document.getElementById('search-results-panel');
        const list = this.document.getElementById('search-results-list');
        const chatsList = this.document.getElementById('chats-list');
        const searchState = this.searchState;

        if (!panel || !list) return;

        panel.style.display = 'flex';
        if (chatsList) chatsList.style.display = 'none';

        if (showLoading || searchState.isSearching) {
            list.innerHTML = `
                <div class="search-loading">
                    <div class="search-loading-spinner"></div>
                    <div class="search-loading-text">Идёт поиск...</div>
                    <div class="search-loading-hint">Проверено сообщений: ${searchState.totalScanned}</div>
                </div>
            `;
            return;
        }

        if (!searchState.query) {
            panel.style.display = 'none';
            if (chatsList) chatsList.style.display = 'block';
            return;
        }

        if (searchState.results.length === 0) {
            list.innerHTML = `
                <div class="search-no-results">
                    <div class="no-results-icon">🔍</div>
                    <div class="no-results-text">Ничего не найдено</div>
                    <div class="no-results-query">по запросу "${escapeHtml(searchState.query)}"</div>
                    <div class="no-results-hint">Проверено сообщений: ${searchState.totalScanned}</div>
                    <button class="search-back-button" id="back-from-no-results">← Назад к списку чатов</button>
                </div>
            `;
            const backBtn = this.document.getElementById('back-from-no-results');
            if (backBtn) backBtn.addEventListener('click', () => this.clearSearch());
            return;
        }

        list.innerHTML = '';
        const header = this.document.createElement('div');
        header.className = 'search-results-header';
        const currentNumber = searchState.currentIndex + 1;
        header.innerHTML = `
            <span class="search-results-count">${currentNumber} из ${searchState.results.length}</span>
            <span class="search-query">"${escapeHtml(searchState.query)}"</span>
        `;
        list.appendChild(header);

        const grouped = new Map();
        for (const result of searchState.results) {
            const key = this.getDateKey(result.message.timestamp) || 'unknown';
            if (!grouped.has(key)) grouped.set(key, []);
            grouped.get(key).push(result);
        }

        for (const [, items] of grouped) {
            const dateSeparator = this.document.createElement('div');
            dateSeparator.className = 'search-date-separator';
            dateSeparator.textContent = this.formatDateSeparator(items[0].message.timestamp);
            list.appendChild(dateSeparator);

            for (const result of items) {
                const index = searchState.results.indexOf(result);
                list.appendChild(this.createResultItem(result, index));
            }
        }

        const backButton = this.document.createElement('div');
        backButton.className = 'search-back-button';
        backButton.textContent = '← Назад к списку чатов';
        backButton.addEventListener('click', () => this.clearSearch());
        list.appendChild(backButton);
    }

    createResultItem(result, index) {
        const message = result.message;
        const isSent = message.sender_id === this.state.currentUser?.id;
        const timeText = this.formatMessageTime(message.timestamp);
        const item = this.document.createElement('div');
        item.className = `search-result-item${index === this.searchState.currentIndex ? ' current-result' : ''}`;
        item.dataset.messageId = message.id;
        item.dataset.index = index;

        const icon = isSent ? '📤' : '📥';
        const senderName = this.getSenderName(message);
        const contentHtml = result.matchType === 'file'
            ? `<div class="search-result-text">${highlightText('📎 ' + result.matchedField, this.searchState.query)}</div>`
            : `<div class="search-result-text">${highlightText(message.text || '', this.searchState.query)}</div>`;

        item.innerHTML = `
            <div class="search-result-content">
                <div class="search-result-icon">${icon}</div>
                <div class="search-result-info">
                    <div class="search-result-header">
                        <span class="search-result-sender">${escapeHtml(senderName)}</span>
                        <span class="search-result-time">${timeText}</span>
                    </div>
                    ${contentHtml}
                </div>
            </div>
        `;

        item.addEventListener('click', async () => {
            this.searchState.currentIndex = index;
            this.highlightSearchResults();
            this.render();
            await this.scrollToResultInChat(message);
        });

        return item;
    }

    getSenderName(message) {
        if (!message) return 'Пользователь';
        if (message.sender_id === this.state.currentUser?.id) return 'Вы';

        const chat = this.state.chats?.find(item => item.id === message.chatid);
        if (chat) {
            const isGroup = chat.type === 'GROUP' || chat.type === 1;

            if (isGroup && Array.isArray(chat.participants)) {
                const participant = chat.participants.find(item => item.id === message.sender_id);
                if (participant) {
                    if (participant.name) return participant.name;
                    if (participant.email) return participant.email.split('@')[0];
                }
            }

            if (!isGroup) {
                if (message.sender_name) return message.sender_name;
                if (chat.other_user_name) return chat.other_user_name;
                if (chat.other_user_email) return chat.other_user_email.split('@')[0];

                if (Array.isArray(chat.participants)) {
                    const other = chat.participants.find(item => item.id !== this.state.currentUser?.id);
                    if (other) {
                        if (other.name) return other.name;
                        if (other.email) return other.email.split('@')[0];
                    }
                }
            }
        }

        return message.sender_name || 'Пользователь';
    }
}

const searchResultsRenderer = new SearchResultsRenderer();

export function escapeHtml(value) {
    if (!value) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function highlightText(text, query) {
    if (!text || !query) return escapeHtml(text);
    const safeText = escapeHtml(text);
    const safeQuery = escapeRegExp(query);
    const regex = new RegExp(`(${safeQuery})`, 'gi');
    return safeText.replace(regex, '<span class="highlight">$1</span>');
}

function escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export { SearchResultsRenderer, searchResultsRenderer };
