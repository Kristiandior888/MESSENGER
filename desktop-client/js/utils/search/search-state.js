class SearchState {
    constructor() {
        this.reset();
    }

    reset() {
        this.query = '';
        this.results = [];
        this.currentIndex = -1;
        this.isSearching = false;
        this.totalScanned = 0;
        this.reachedEnd = false;
        this.chatId = null;
    }
}

const searchState = new SearchState();

export { SearchState, searchState };
