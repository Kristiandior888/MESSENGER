const { StopListRepositoryPort } = require('../../domain/ports/StopListRepositoryPort.js');

class StopListAdapter extends StopListRepositoryPort {
    constructor() {
        super();
        this.stopWords = ['дурак', 'идиот', 'бред', 'тупой', 'заткнись', 'дурацкий'];
    }

    async getStopWords() {
        return this.stopWords;
    }
}
module.exports = { StopListAdapter };