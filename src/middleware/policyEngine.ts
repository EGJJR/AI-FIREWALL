import { ChatCompletionRequest, ChatMessage } from '../types';
import { loadPolicyConfig } from '../config/policy';
import { LLMGuardInputScanner } from '../scanners/llmGuardInputScanner';
import { R2D2Redactor } from '../redaction/r2d2Redactor';

export class PolicyEngine {
  private policy: ReturnType<typeof loadPolicyConfig>;
  private inputScanner: LLMGuardInputScanner;
  private redactor: R2D2Redactor;

  constructor() {
    this.policy = loadPolicyConfig();
    this.inputScanner = new LLMGuardInputScanner();
    this.redactor = new R2D2Redactor();
  }

  async validateRequest(request: ChatCompletionRequest): Promise<{
    isValid: boolean;
    violations: Array<{ type: string; message: string }>;
    sanitizedRequest?: ChatCompletionRequest;
  }> {
    const violations: Array<{ type: string; message: string }> = [];

    // Check provider
    const provider = request.provider || 'openai';
    if (!this.policy.inputPolicies.allowedProviders.includes(provider)) {
      violations.push({
        type: 'INVALID_PROVIDER',
        message: `Provider ${provider} is not allowed`,
      });
    }

    // Check message length
    const totalLength = request.messages.reduce((sum, msg) => sum + msg.content.length, 0);
    if (totalLength > this.policy.inputPolicies.maxLength) {
      violations.push({
        type: 'MAX_LENGTH_EXCEEDED',
        message: `Total message length exceeds ${this.policy.inputPolicies.maxLength} characters`,
      });
    }

    // Scan for prompt injection and toxicity
    if (this.policy.inputPolicies.scanForPromptInjection || this.policy.inputPolicies.scanForToxicity) {
      const allContent = request.messages.map((m) => m.content).join('\n');
      const scanResult = await this.inputScanner.scan(allContent);
      if (!scanResult.isSafe) {
        for (const violation of scanResult.violations) {
          violations.push({
            type: violation.type,
            message: violation.message,
          });
        }
      }
    }

    // Redact if required
    let sanitizedRequest: ChatCompletionRequest | undefined;
    if (this.policy.inputPolicies.requireRedaction) {
      const redactionResult = await this.redactor.redactMessages(request.messages);
      sanitizedRequest = {
        ...request,
        messages: redactionResult.sanitizedMessages as ChatMessage[],
      };
    } else {
      sanitizedRequest = request;
    }

    return {
      isValid: violations.length === 0,
      violations,
      sanitizedRequest,
    };
  }

  async validateResponse(response: string): Promise<{
    isValid: boolean;
    violations: Array<{ type: string; message: string }>;
  }> {
    const violations: Array<{ type: string; message: string }> = [];

    // Check length
    if (response.length > this.policy.outputPolicies.maxLength) {
      violations.push({
        type: 'MAX_LENGTH_EXCEEDED',
        message: `Response length exceeds ${this.policy.outputPolicies.maxLength} characters`,
      });
    }

    // Additional output validation can be added here
    // (e.g., JSON schema validation, hallucinated PII detection)

    return {
      isValid: violations.length === 0,
      violations,
    };
  }
}

