const { StopListPolicy } = require('../../domain/policies/StopListPolicy.js');

class CheckMessageUseCase {
    constructor(stopListRepository) {
        this.stopListRepository = stopListRepository;
    }

    async execute(text) {
        const stopWords = await this.stopListRepository.getStopWords();
        const violations = StopListPolicy.findViolations(text, stopWords);
        return {
            isClean: violations.length === 0,
            violations: violations
        };
    }
}
module.exports = { CheckMessageUseCase };