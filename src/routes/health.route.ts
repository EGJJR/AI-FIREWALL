import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { getDatabase } from '../database/connection';
import { loadPolicyConfig } from '../config/policy';
import { loadProviderConfigs } from '../config/providers';
import env from '../config/env';
import axios from 'axios';

export async function healthRoute(fastify: FastifyInstance) {
  fastify.get('/health', async (_request: FastifyRequest, reply: FastifyReply) => {
    const health: {
      status: string;
      timestamp: number;
      services: Record<string, { status: string; message?: string }>;
    } = {
      status: 'healthy',
      timestamp: Date.now(),
      services: {},
    };

    // Check database
    try {
      const db = getDatabase();
      await db.query('SELECT 1');
      health.services.database = { status: 'healthy' };
    } catch (error: any) {
      health.status = 'degraded';
      health.services.database = { status: 'unhealthy', message: error.message };
    }

    // Check Presidio service (optional: app falls back to regex PII detection when unavailable)
    try {
      await axios.get(`${env.PRESIDIO_SERVICE_URL}/health`, { timeout: 2000 });
      health.services.presidio = { status: 'healthy' };
    } catch (error: any) {
      health.services.presidio = { status: 'unhealthy', message: 'Service unavailable (using regex fallback)' };
      // Presidio is optional; do not set overall status to degraded
    }

    // Check LLM-Guard service (optional)
    if (env.LLM_GUARD_SERVICE_URL && env.LLM_GUARD_SERVICE_URL !== 'http://localhost:5001') {
      try {
        await axios.get(`${env.LLM_GUARD_SERVICE_URL}/health`, { timeout: 2000 });
        health.services.llmGuard = { status: 'healthy' };
      } catch (error: any) {
        health.services.llmGuard = { status: 'unhealthy', message: 'Service unavailable' };
        // LLM-Guard is optional; do not set overall status to degraded
      }
    }

    // Check configuration
    try {
      loadPolicyConfig();
      loadProviderConfigs();
      health.services.config = { status: 'healthy' };
    } catch (error: any) {
      health.status = 'degraded';
      health.services.config = { status: 'unhealthy', message: error.message };
    }

    const statusCode = health.status === 'healthy' ? 200 : 503;
    return reply.status(statusCode).send(health);
  });
}

