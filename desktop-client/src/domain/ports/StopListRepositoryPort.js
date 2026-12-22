class StopListRepositoryPort {
    async getStopWords() {
        throw new Error('Метод getStopWords() должен быть реализован');
    }
}

module.exports = { StopListRepositoryPort };
