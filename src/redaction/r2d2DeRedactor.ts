import { R2D2Mapper } from './r2d2Mapper';

export class R2D2DeRedactor {
  private mapper: R2D2Mapper;

  constructor() {
    this.mapper = new R2D2Mapper();
  }

  async deRedact(text: string): Promise<string> {
    // Extract all tokens from text (format: TYPE_001, TYPE_002, etc.)
    const tokenRegex = /\b[A-Z_]+_\d{3}\b/g;
    const matches = Array.from(text.matchAll(tokenRegex));
    const tokens = Array.from(new Set(matches.map((m) => m[0])));

    if (tokens.length === 0) {
      return text;
    }

    // Get all mappings from database
    const mapping = await this.mapper.getAllMappings(tokens);

    // Replace tokens with original values in reverse order (to preserve positions)
    let deRedactedText = text;
    const sortedTokens = Array.from(Object.keys(mapping)).sort((a, b) => {
      const posA = deRedactedText.lastIndexOf(a);
      const posB = deRedactedText.lastIndexOf(b);
      return posB - posA;
    });

    for (const token of sortedTokens) {
      const original = mapping[token].original;
      deRedactedText = deRedactedText.replace(new RegExp(token, 'g'), original);
    }

    return deRedactedText;
  }

  async deRedactMessage(message: string): Promise<string> {
    return this.deRedact(message);
  }

  async deRedactMessages(messages: Array<{ role: string; content: string }>): Promise<
    Array<{ role: string; content: string }>
  > {
    const deRedactedMessages: Array<{ role: string; content: string }> = [];

    for (const message of messages) {
      const deRedactedContent = await this.deRedact(message.content);
      deRedactedMessages.push({
        role: message.role,
        content: deRedactedContent,
      });
    }

    return deRedactedMessages;
  }
}

