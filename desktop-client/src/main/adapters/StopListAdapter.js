class StopListAdapter {
    constructor() {
        this.stopWords = ['дурак', 'идиот', 'бред', 'тупой', 'заткнись', 'дурацкий'];
    }

    async getStopWords() {
        return this.stopWords;
    }
}
module.exports = { StopListAdapter };