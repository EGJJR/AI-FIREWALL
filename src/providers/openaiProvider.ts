import axios, { AxiosInstance } from 'axios';
import { BaseProvider } from './baseProvider';
import { ChatCompletionRequest, ChatCompletionResponse } from '../types';
import env from '../config/env';
import { createPooledClient } from '../utils/httpClientPool';

export class OpenAIProvider extends BaseProvider {
  private client: AxiosInstance;
  private apiKey: string;

  constructor() {
    super('openai');
    this.apiKey = env.OPENAI_API_KEY || '';
    if (!this.apiKey) {
      throw new Error('OpenAI API key not configured');
    }

    // Use pooled client for connection reuse (keep-alive)
    this.client = createPooledClient(
      this.config?.baseUrl || 'https://api.openai.com/v1',
      this.config?.timeout || 30000
    );
    this.client.defaults.headers['Authorization'] = `Bearer ${this.apiKey}`;
    this.client.defaults.headers['Content-Type'] = 'application/json';
  }

  async createCompletion(request: ChatCompletionRequest): Promise<ChatCompletionResponse> {
    const model = this.getModel(request);

    try {
      const response = await this.client.post('/chat/completions', {
        model,
        messages: request.messages,
        temperature: request.temperature ?? 0.7,
        max_tokens: request.max_tokens,
        stream: request.stream ?? false,
      });

      return response.data;
    } catch (error: any) {
      if (axios.isAxiosError(error)) {
        throw new Error(`OpenAI API error: ${error.response?.data?.error?.message || error.message}`);
      }
      throw error;
    }
  }
}

