import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { authenticateJWT } from '../middleware/jwtAuth';
import { ApiKeyService } from '../services/apiKeyService';
import { UsageTrackingService } from '../services/usageTrackingService';
import { AuditLogger } from '../logging/auditLogger';

const createApiKeySchema = z.object({
  name: z.string().optional(),
  expiresInDays: z.number().positive().optional(),
});

export async function userRoute(fastify: FastifyInstance) {
  const apiKeyService = new ApiKeyService();
  const usageTracker = new UsageTrackingService();
  const auditLogger = new AuditLogger();

  // Get user's API keys
  fastify.get('/api/user/api-keys', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const auth = await authenticateJWT(request, reply);
      if (!auth) return;

      const apiKeys = await apiKeyService.listApiKeys(auth.companyId);

      return reply.send(
        apiKeys.map((key) => ({
          id: key.id,
          name: key.name,
          createdAt: key.createdAt,
          lastUsedAt: key.lastUsedAt,
          expiresAt: key.expiresAt,
          isActive: key.isActive,
        }))
      );
    } catch (error: any) {
      fastify.log.error(error);
      return reply.status(500).send({
        error: {
          type: 'internal_error',
          message: error.message || 'Internal server error',
        },
      });
    }
  });

  // Create new API key
  fastify.post('/api/user/api-keys', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const auth = await authenticateJWT(request, reply);
      if (!auth) return;

      const body = createApiKeySchema.parse(request.body);
      const { key, apiKey } = await apiKeyService.createApiKey(
        auth.companyId,
        body.name,
        body.expiresInDays
      );

      return reply.status(201).send({
        ...apiKey,
        key, // Only shown once!
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({
          error: {
            type: 'validation_error',
            message: 'Invalid request format',
            details: error.errors,
          },
        });
      }

      fastify.log.error(error);
      return reply.status(500).send({
        error: {
          type: 'internal_error',
          message: error.message || 'Internal server error',
        },
      });
    }
  });

  // Delete API key
  fastify.delete('/api/user/api-keys/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const auth = await authenticateJWT(request, reply);
      if (!auth) return;

      const params = request.params as { id: string };

      // Verify the API key belongs to the user's company
      const apiKeys = await apiKeyService.listApiKeys(auth.companyId);
      const apiKey = apiKeys.find((k) => k.id === params.id);

      if (!apiKey) {
        return reply.status(404).send({
          error: {
            type: 'not_found',
            message: 'API key not found',
          },
        });
      }

      await apiKeyService.deactivateApiKey(params.id);

      return reply.send({
        message: 'API key deactivated successfully',
        id: params.id,
      });
    } catch (error: any) {
      fastify.log.error(error);
      return reply.status(500).send({
        error: {
          type: 'internal_error',
          message: error.message || 'Internal server error',
        },
      });
    }
  });

  // Get usage stats
  fastify.get('/api/user/usage', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const auth = await authenticateJWT(request, reply);
      if (!auth) return;

      const query = request.query as { days?: string };
      const days = query.days ? parseInt(query.days, 10) : 30;

      const usage = await usageTracker.getUsage(auth.companyId);
      const records = await usageTracker.getUsageByTimeRange(auth.companyId, days);

      return reply.send({
        summary: usage,
        records: records.slice(0, 100), // Limit to 100 most recent
      });
    } catch (error: any) {
      fastify.log.error(error);
      return reply.status(500).send({
        error: {
          type: 'internal_error',
          message: error.message || 'Internal server error',
        },
      });
    }
  });

  // Get dashboard data
  fastify.get('/api/user/dashboard', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const auth = await authenticateJWT(request, reply);
      if (!auth) return;

      // Get company info
      const company = await apiKeyService.getCompany(auth.companyId);
      if (!company) {
        return reply.status(404).send({
          error: {
            type: 'not_found',
            message: 'Company not found',
          },
        });
      }

      // Get API keys count
      const apiKeys = await apiKeyService.listApiKeys(auth.companyId);
      const activeKeys = apiKeys.filter((k) => k.isActive).length;

      // Get usage stats
      const usage = await usageTracker.getUsage(auth.companyId);

      // Get recent logs (last 24 hours)
      const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
      const recentLogs = await auditLogger.getLogs(10, 0, undefined, auth.companyId, oneDayAgo);

      return reply.send({
        company: {
          id: company.id,
          name: company.name,
          email: company.email,
          tier: company.tier,
          rateLimitMax: company.rateLimitMax,
          rateLimitWindow: company.rateLimitWindow,
        },
        apiKeys: {
          total: apiKeys.length,
          active: activeKeys,
        },
        usage: {
          totalTokens: usage.totalTokens,
          totalCost: usage.totalCost,
          requestCount: usage.requestCount,
        },
        recentActivity: recentLogs.map((log) => ({
          id: log.id,
          timestamp: log.timestamp,
          endpoint: log.endpoint,
          model: log.model,
          tokensUsed: log.tokensUsed,
          violations: log.violations.length,
        })),
      });
    } catch (error: any) {
      fastify.log.error(error);
      return reply.status(500).send({
        error: {
          type: 'internal_error',
          message: error.message || 'Internal server error',
        },
      });
    }
  });

  // Upgrade company tier
  fastify.post('/api/user/upgrade', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const auth = await authenticateJWT(request, reply);
      if (!auth) return;

      // Update company tier to paid
      const updatedCompany = await apiKeyService.updateCompanyTier(auth.companyId, 'paid');

      return reply.send({
        message: 'Successfully upgraded to paid tier',
        company: {
          id: updatedCompany.id,
          name: updatedCompany.name,
          tier: updatedCompany.tier,
          rateLimitMax: updatedCompany.rateLimitMax,
          rateLimitWindow: updatedCompany.rateLimitWindow,
        },
      });
    } catch (error: any) {
      fastify.log.error(error);
      return reply.status(500).send({
        error: {
          type: 'internal_error',
          message: error.message || 'Internal server error',
        },
      });
    }
  });
}

