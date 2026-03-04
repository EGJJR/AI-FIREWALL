import { ChatCompletionRequest, ChatCompletionResponse } from '../types';
import { getProviderConfig } from '../config/providers';

export abstract class BaseProvider {
  protected config: ReturnType<typeof getProviderConfig>;

  constructor(providerName: string) {
    const config = getProviderConfig(providerName);
    if (!config) {
      throw new Error(`Provider ${providerName} not configured`);
    }
    if (!config.enabled) {
      throw new Error(`Provider ${providerName} is not enabled`);
    }
    this.config = config;
  }

  abstract createCompletion(request: ChatCompletionRequest): Promise<ChatCompletionResponse>;

  protected getModel(request: ChatCompletionRequest): string {
    return request.model || (this.config?.defaultModel || 'unknown');
  }
}

