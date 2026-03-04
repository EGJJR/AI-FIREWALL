// LLM-based semantic detection for complex redaction scenarios
// Detects: MNPI, deal terms, medical context, shipment details, trust/estate info

import { ProviderRouter } from '../providers/providerRouter';

export interface SemanticDetection {
  type: string;
  text: string;
  position: number;
  confidence: number;
  redactionTag: string;
}

export interface SemanticDetectorOptions {
  enableLLM?: boolean;
  llmProvider?: 'openai' | 'anthropic';
  llmModel?: string;
}

export class SemanticDetector {
  private providerRouter: ProviderRouter;
  private enableLLM: boolean;

  constructor(options: SemanticDetectorOptions = {}) {
    this.providerRouter = new ProviderRouter();
    // DEFAULT: FALSE for security - LLM should not see sensitive data
    this.enableLLM = options.enableLLM ?? false;
  }

  /**
   * Detect semantic patterns that require LLM understanding
   * Falls back to rule-based if LLM is unavailable or times out
   */
  async detect(text: string, options: SemanticDetectorOptions = {}): Promise<SemanticDetection[]> {
    const detections: SemanticDetection[] = [];

    // Always run rule-based detection first (fast and reliable)
    detections.push(...this.detectRuleBased(text));

    // LLM-based detection for complex cases (optional, can timeout)
    // Only enable for shorter texts to avoid timeouts
    if (options.enableLLM !== false && this.enableLLM && text.length < 10000) {
      try {
        const llmDetections = await this.detectWithLLM(text, options);
        detections.push(...llmDetections);
      } catch (error: any) {
        // Silently continue - rule-based detection already caught most cases
        // Only log if it's not a timeout (timeouts are expected for long texts)
        if (error.message && !error.message.includes('timeout')) {
          console.warn('LLM semantic detection failed, using rule-based only:', error.message);
        }
      }
    }

    // Remove duplicates and sort by position
    return this.deduplicateDetections(detections).sort((a, b) => b.position - a.position);
  }

  /**
   * Rule-based detection for semantic patterns
   */
  private detectRuleBased(text: string): SemanticDetection[] {
    const detections: SemanticDetection[] = [];

    // MNPI indicators
    const mnpiPatterns = [
      /\b(?:material\s+non[- ]?public|MNPI|insider\s+information|confidential\s+financial|non[- ]?public\s+information)\b/gi,
      /\b(?:earnings|revenue|EBITDA|guidance|forecast|projection)\s+(?:for|of|in)\s+\d{4}\b/gi,
      /\b(?:acquisition|merger|deal|transaction)\s+(?:announcement|closing|valuation|terms)\b/gi,
    ];

    for (const pattern of mnpiPatterns) {
      const matches = Array.from(text.matchAll(pattern));
      for (const match of matches) {
        if (match.index !== undefined) {
          detections.push({
            type: 'MNPI',
            text: match[0],
            position: match.index,
            confidence: 0.85,
            redactionTag: '[REDACTED_MNPI]',
          });
        }
      }
    }

    // Deal terms context
    const dealTermPatterns = [
      /\b(?:purchase\s+price|enterprise\s+value|valuation|deal\s+value|transaction\s+value)\s*(?:of|is|at)?\s*\$?\s*[\d,]+(?:\.\d+)?\s*(?:million|M|billion|B)?\b/gi,
      /\b(?:earnout|earn\s*out|contingent\s+consideration)\s*(?:of|is|at)?\s*\$?\s*[\d,]+(?:\.\d+)?\s*(?:million|M)?\b/gi,
      /\b(?:equity\s+rollover|rollover\s+equity|founder\s+equity|management\s+equity)\s*(?:of|is|at)?\s*\$?\s*[\d,]+(?:\.\d+)?\s*(?:million|M)?\b/gi,
    ];

    for (const pattern of dealTermPatterns) {
      const matches = Array.from(text.matchAll(pattern));
      for (const match of matches) {
        if (match.index !== undefined) {
          detections.push({
            type: 'DEAL_TERMS',
            text: match[0],
            position: match.index,
            confidence: 0.9,
            redactionTag: '[REDACTED_DEAL_TERMS]',
          });
        }
      }
    }

    // Medical/PHI context
    const medicalPatterns = [
      /\b(?:patient|medical\s+record|diagnosis|prescription|treatment|symptom|condition|disease)\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\b/gi,
      /\b(?:HIPAA|PHI|protected\s+health\s+information|medical\s+information)\b/gi,
      /\b(?:temperature\s+control|medical\s+equipment|medical\s+device|requires\s+medical)\b/gi,
    ];

    for (const pattern of medicalPatterns) {
      const matches = Array.from(text.matchAll(pattern));
      for (const match of matches) {
        if (match.index !== undefined) {
          detections.push({
            type: 'MEDICAL',
            text: match[0],
            position: match.index,
            confidence: 0.85,
            redactionTag: '[REDACTED_MEDICAL]',
          });
        }
      }
    }

    // Shipment/customer context
    const shipmentPatterns = [
      /\b(?:pickup\s+for|delivery\s+to|ship\s+to|customer|client)\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\s+[A-Za-z0-9\s,]+(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr)\b/gi,
      /\b(?:shipment|delivery|tracking|BOL|bill\s+of\s+lading)\s+(?:for|to|reference)\s+[A-Z0-9-]+\b/gi,
    ];

    for (const pattern of shipmentPatterns) {
      const matches = Array.from(text.matchAll(pattern));
      for (const match of matches) {
        if (match.index !== undefined) {
          detections.push({
            type: 'SHIPMENT',
            text: match[0],
            position: match.index,
            confidence: 0.8,
            redactionTag: '[REDACTED_TRACKING]',
          });
        }
      }
    }

    // Trust/estate context
    const trustPatterns = [
      /\b(?:trust|estate|beneficiary|beneficiaries|heir|heirs)\s+(?:of|for)?\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\s+(?:Family\s+)?Trust\b/gi,
      /\b[A-Z][a-z]+\s+Family\s+Trust\b/g,
    ];

    for (const pattern of trustPatterns) {
      const matches = Array.from(text.matchAll(pattern));
      for (const match of matches) {
        if (match.index !== undefined) {
          detections.push({
            type: 'TRUST',
            text: match[0],
            position: match.index,
            confidence: 0.9,
            redactionTag: '[REDACTED_TRUST]',
          });
        }
      }
    }

    return detections;
  }

  /**
   * Use LLM to detect complex semantic patterns
   * Wrapped with timeout to prevent hanging
   */
  private async detectWithLLM(text: string, options: SemanticDetectorOptions): Promise<SemanticDetection[]> {
    const provider = options.llmProvider || 'openai';
    const model = options.llmModel || (provider === 'openai' ? 'gpt-4' : 'claude-3-opus');
    const timeout = 10000; // 10 second timeout for LLM calls

    const prompt = `You are a security redaction expert. Analyze the following text and identify ALL sensitive information that should be redacted.

Focus on detecting:
1. Material Non-Public Information (MNPI): financial projections, earnings, valuations, deal terms
2. Deal terms: purchase prices, earnouts, equity percentages, rollover amounts
3. Medical/PHI information: patient data, medical conditions, prescriptions
4. Shipment details: customer names with addresses, tracking references
5. Trust/estate information: trust names, beneficiaries, estate details
6. Executive names in business context
7. Any narrative containing PII or sensitive financial data

Return ONLY a JSON array of detections. Each detection should have:
- type: "MNPI" | "DEAL_TERMS" | "MEDICAL" | "SHIPMENT" | "TRUST" | "PERSON" | "FINANCIAL"
- text: the exact text to redact
- position: character position in original text
- confidence: 0.0-1.0
- redactionTag: appropriate tag like [REDACTED_MNPI], [REDACTED_DEAL_TERMS], etc.

Text to analyze:
${text.substring(0, 4000)} // Reduced limit for faster processing

Return JSON array only, no other text.`;

    try {
      // Wrap LLM call with timeout
      const llmPromise = this.providerRouter.route({
        provider: provider as 'openai' | 'anthropic' | 'local',
        model: model,
        messages: [
          {
            role: 'system',
            content: 'You are a security redaction expert. Return only valid JSON arrays.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.1,
        max_tokens: 1500, // Reduced for faster response
      });

      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('LLM detection timeout')), timeout);
      });

      const response = await Promise.race([llmPromise, timeoutPromise]);

      const content = response.choices[0]?.message?.content || '[]';
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const detections = JSON.parse(jsonMatch[0]) as SemanticDetection[];
        // Validate and filter detections
        return detections.filter((d) => d.type && d.text && typeof d.position === 'number');
      }
    } catch (error: any) {
      // Silently fail - rule-based detection will still work
      if (error.message !== 'LLM detection timeout') {
        console.warn('LLM semantic detection error (continuing with rule-based only):', error.message);
      }
    }

    return [];
  }

  /**
   * Remove duplicate detections (same position and type)
   */
  private deduplicateDetections(detections: SemanticDetection[]): SemanticDetection[] {
    const seen = new Set<string>();
    const unique: SemanticDetection[] = [];

    for (const detection of detections) {
      const key = `${detection.position}_${detection.type}_${detection.text.substring(0, 20)}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(detection);
      }
    }

    return unique;
  }
}

