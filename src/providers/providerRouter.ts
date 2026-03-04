import { ChatCompletionRequest, ChatCompletionResponse } from '../types';
import { OpenAIProvider } from './openaiProvider';
import { AnthropicProvider } from './anthropicProvider';
import { LocalProvider } from './localProvider';
import { BaseProvider } from './baseProvider';

export class ProviderRouter {
  private providers: Map<string, BaseProvider> = new Map();

  constructor() {
    // Lazy provider initialization - only create when needed
    // This prevents errors at module load time
  }

  private ensureProvider(name: string): void {
    if (this.providers.has(name)) {
      return; // Already initialized
    }

    try {
      if (name === 'openai') {
        this.providers.set('openai', new OpenAIProvider());
      } else if (name === 'anthropic') {
        this.providers.set('anthropic', new AnthropicProvider());
      } else if (name === 'local') {
        this.providers.set('local', new LocalProvider());
      }
    } catch (error: any) {
      // Silently skip if provider not configured/enabled
      // This is expected for optional providers like 'local'
      if (error.message && !error.message.includes('not enabled') && !error.message.includes('not configured')) {
        console.warn(`${name} provider not available:`, error.message);
      }
    }
  }

  async route(request: ChatCompletionRequest): Promise<ChatCompletionResponse> {
    const providerName = request.provider || 'openai';
    
    // Lazy initialization - only create provider when needed
    this.ensureProvider(providerName);
    
    const provider = this.providers.get(providerName);

    if (!provider) {
      throw new Error(`Provider ${providerName} not available`);
    }

    return provider.createCompletion(request);
  }

  getAvailableProviders(): string[] {
    return Array.from(this.providers.keys());
  }
}

