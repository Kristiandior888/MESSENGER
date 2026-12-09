class TextRewriterPort {
    async rewrite(text, reason) {
        throw new Error("Метод rewrite() должен быть реализован");
    }
}
module.exports = { TextRewriterPort };