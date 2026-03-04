import axios, { AxiosInstance } from 'axios';
import { BaseProvider } from './baseProvider';
import { ChatCompletionRequest, ChatCompletionResponse } from '../types';

export class LocalProvider extends BaseProvider {
  private client: AxiosInstance;

  constructor() {
    super('local');
    this.client = axios.create({
      baseURL: this.config?.baseUrl || 'http://localhost:11434',
      timeout: this.config?.timeout || 60000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  async createCompletion(request: ChatCompletionRequest): Promise<ChatCompletionResponse> {
    const model = this.getModel(request);

    try {
      // Assuming local provider uses OpenAI-compatible API (like Ollama with OpenAI compatibility)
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
        throw new Error(`Local provider error: ${error.response?.data?.error?.message || error.message}`);
      }
      throw error;
    }
  }
}

