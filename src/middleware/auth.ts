import { FastifyRequest, FastifyReply } from 'fastify';
import { ApiKeyService } from '../services/apiKeyService';
import { Company } from '../types';
import env from '../config/env';

// Extend FastifyRequest to include company
declare module 'fastify' {
  interface FastifyRequest {
    company?: Company;
  }
}

export async function authenticateRequest(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<Company | null> {
  const requireAuth = env.REQUIRE_AUTH === 'true';
  const apiKeyService = new ApiKeyService();
  
  // Get API key from header (Authorization: Bearer sk_... or X-API-Key: sk_...)
  const authHeader = request.headers.authorization;
  const apiKeyHeader = request.headers['x-api-key'] as string;
  
  let apiKey: string | undefined;
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    apiKey = authHeader.substring(7);
  } else if (apiKeyHeader) {
    apiKey = apiKeyHeader;
  }

  // If authentication is required but no key provided
  if (requireAuth && !apiKey) {
    reply.status(401).send({
      error: {
        type: 'authentication_required',
        message: 'API key required. Provide via Authorization: Bearer <key> or X-API-Key header',
      },
    });
    return null;
  }

  // If no key provided and auth is optional, use default free tier company
  if (!apiKey && !requireAuth) {
    // Try to find a default free tier company
    const companies = await apiKeyService.listCompanies();
    const freeTierCompany = companies.find(c => c.tier === 'free' && c.name === 'Free Tier Testing');
    
    if (freeTierCompany) {
      request.company = freeTierCompany;
      return freeTierCompany;
    }
    
    // If no free tier company exists and auth is optional, still allow request
    // but without company tracking (for backward compatibility)
    return null;
  }

  // Validate API key
  if (apiKey) {
    const validation = await apiKeyService.validateApiKey(apiKey);
    
    if (!validation) {
      if (requireAuth) {
        reply.status(401).send({
          error: {
            type: 'invalid_api_key',
            message: 'Invalid or expired API key',
          },
        });
        return null;
      }
      // If auth is optional, continue without company
      return null;
    }

    // Attach company to request
    request.company = validation.company;
    return validation.company;
  }

  return null;
}

