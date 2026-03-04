// HTTP client pool with keep-alive connections
// Reusable across all HTTP clients

import axios, { AxiosInstance } from 'axios';
import https from 'https';
import http from 'http';

// Shared keep-alive agents
export const httpsKeepAliveAgent = new https.Agent({
  keepAlive: true,
  maxSockets: 100,
  maxFreeSockets: 20,
  timeout: 30000,
  keepAliveMsecs: 1000,
});

export const httpKeepAliveAgent = new http.Agent({
  keepAlive: true,
  maxSockets: 100,
  maxFreeSockets: 20,
  timeout: 30000,
  keepAliveMsecs: 1000,
});

/**
 * Create optimized axios instance with connection pooling
 */
export function createPooledClient(baseURL: string, timeout: number = 30000): AxiosInstance {
  const isHttps = baseURL.startsWith('https://');
  
  return axios.create({
    baseURL,
    timeout,
    httpAgent: isHttps ? undefined : httpKeepAliveAgent,
    httpsAgent: isHttps ? httpsKeepAliveAgent : undefined,
    headers: {
      'Connection': 'keep-alive',
    },
  });
}




