class RewriteMessageUseCase {
    constructor(textRewriter) {
        this.textRewriter = textRewriter;
    }

    async execute(text, reason = 'manual') {
        if (!text || text.trim() === '') {
            return { original: text, suggested: text };
        }
        return await this.textRewriter.rewrite(text, reason);
    }
}
module.exports = { RewriteMessageUseCase };