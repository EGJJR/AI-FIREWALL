import axios, { AxiosInstance } from 'axios';
import { BaseProvider } from './baseProvider';
import { ChatCompletionRequest, ChatCompletionResponse } from '../types';
import env from '../config/env';
import { createPooledClient } from '../utils/httpClientPool';

export class AnthropicProvider extends BaseProvider {
  private client: AxiosInstance;
  private apiKey: string;

  constructor() {
    super('anthropic');
    this.apiKey = env.ANTHROPIC_API_KEY || '';
    if (!this.apiKey) {
      throw new Error('Anthropic API key not configured');
    }

    // Use pooled client for connection reuse (keep-alive)
    this.client = createPooledClient(
      this.config?.baseUrl || 'https://api.anthropic.com/v1',
      this.config?.timeout || 30000
    );
    this.client.defaults.headers['x-api-key'] = this.apiKey;
    this.client.defaults.headers['anthropic-version'] = '2023-06-01';
    this.client.defaults.headers['Content-Type'] = 'application/json';
  }

  async createCompletion(request: ChatCompletionRequest): Promise<ChatCompletionResponse> {
    const model = this.getModel(request);

    try {
      const response = await this.client.post('/messages', {
        model,
        messages: request.messages,
        temperature: request.temperature ?? 0.7,
        max_tokens: request.max_tokens ?? 1024,
      });

      // Transform Anthropic response to OpenAI-compatible format
      const anthropicResponse = response.data;
      return {
        id: `chatcmpl-${Date.now()}`,
        object: 'chat.completion',
        created: Math.floor(Date.now() / 1000),
        model,
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: anthropicResponse.content[0]?.text || '',
            },
            finish_reason: anthropicResponse.stop_reason || 'stop',
          },
        ],
        usage: {
          prompt_tokens: anthropicResponse.usage?.input_tokens || 0,
          completion_tokens: anthropicResponse.usage?.output_tokens || 0,
          total_tokens: (anthropicResponse.usage?.input_tokens || 0) + (anthropicResponse.usage?.output_tokens || 0),
        },
      };
    } catch (error: any) {
      if (axios.isAxiosError(error)) {
        throw new Error(`Anthropic API error: ${error.response?.data?.error?.message || error.message}`);
      }
      throw error;
    }
  }
}

