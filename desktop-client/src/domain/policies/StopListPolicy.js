class StopListPolicy {
    static findViolations(text, stopWords) {
        if (!text) return [];
        const lowerText = text.toLowerCase();
        return stopWords.filter(word => lowerText.includes(word.toLowerCase()));
    }
}
module.exports = { StopListPolicy };