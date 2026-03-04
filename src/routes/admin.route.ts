import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { reloadPolicyConfig, loadPolicyConfig } from '../config/policy';
import { loadProviderConfigs } from '../config/providers';
import { ProviderRouter } from '../providers/providerRouter';
import { R2D2Mapper } from '../redaction/r2d2Mapper';
import { ApiKeyService } from '../services/apiKeyService';
import { UsageTrackingService } from '../services/usageTrackingService';

const updatePolicySchema = z.object({
  inputPolicies: z
    .object({
      maxLength: z.number().positive().optional(),
      blockedPatterns: z.array(z.string()).optional(),
      allowedProviders: z.array(z.string()).optional(),
      requireRedaction: z.boolean().optional(),
      scanForSecrets: z.boolean().optional(),
      scanForPII: z.boolean().optional(),
      scanForToxicity: z.boolean().optional(),
      scanForPromptInjection: z.boolean().optional(),
    })
    .optional(),
  outputPolicies: z
    .object({
      maxLength: z.number().positive().optional(),
      blockHallucinatedPII: z.boolean().optional(),
      validateJSON: z.boolean().optional(),
      enforceSchema: z.boolean().optional(),
      scanForSecrets: z.boolean().optional(),
      scanForToxicity: z.boolean().optional(),
    })
    .optional(),
  redactionRules: z.record(z.boolean()).optional(),
  logging: z
    .object({
      logAllRequests: z.boolean().optional(),
      logViolations: z.boolean().optional(),
      logSanitizedInput: z.boolean().optional(),
      logSanitizedOutput: z.boolean().optional(),
      retentionDays: z.number().positive().optional(),
    })
    .optional(),
});

export async function adminRoute(fastify: FastifyInstance) {
  fastify.get('/v1/admin/policies', async (_request: FastifyRequest, reply: FastifyReply) => {
    try {
      const policies = loadPolicyConfig();
      return reply.send(policies);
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

  fastify.post('/v1/admin/policies', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = updatePolicySchema.parse(request.body);
      // In a real implementation, you would update the policy file
      // For now, we'll just reload the config
      const updated = reloadPolicyConfig();
      return reply.send({
        message: 'Policy update would be applied here',
        currentPolicy: updated,
        requestedChanges: body,
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({
          error: {
            type: 'validation_error',
            message: 'Invalid policy format',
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

  fastify.get('/v1/admin/providers', async (_request: FastifyRequest, reply: FastifyReply) => {
    try {
      const providers = loadProviderConfigs();
      const router = new ProviderRouter();
      const available = router.getAvailableProviders();

      return reply.send({
        configured: providers,
        available,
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

  fastify.get('/v1/admin/redaction-tokens', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const query = request.query as { limit?: string; type?: string };
      const limit = parseInt(query.limit || '100', 10);

      // This would need to be implemented in the mapper
      return reply.send({
        message: 'Token listing would be implemented here',
        limit,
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

  fastify.post('/v1/admin/cleanup', async (_request: FastifyRequest, reply: FastifyReply) => {
    try {
      const mapper = new R2D2Mapper();
      await mapper.cleanupExpiredTokens();

      const { AuditLogger } = await import('../logging/auditLogger');
      const auditLogger = new AuditLogger();
      await auditLogger.cleanupOldLogs();

      return reply.send({
        message: 'Cleanup completed',
        timestamp: Date.now(),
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

  // Company management routes
  const apiKeyService = new ApiKeyService();
  const usageTracker = new UsageTrackingService();

  const createCompanySchema = z.object({
    name: z.string().min(1),
    email: z.string().email().optional(),
    tier: z.enum(['free', 'paid']).default('free'),
  });

  const createApiKeySchema = z.object({
    companyId: z.string(),
    name: z.string().optional(),
    expiresInDays: z.number().positive().optional(),
  });

  fastify.post('/v1/admin/companies', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = createCompanySchema.parse(request.body);
      const company = await apiKeyService.createCompany(body.name, body.email, body.tier);
      return reply.status(201).send(company);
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

  fastify.get('/v1/admin/companies', async (_request: FastifyRequest, reply: FastifyReply) => {
    try {
      const companies = await apiKeyService.listCompanies();
      return reply.send(companies);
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

  fastify.get('/v1/admin/companies/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const params = request.params as { id: string };
      const company = await apiKeyService.getCompany(params.id);
      if (!company) {
        return reply.status(404).send({
          error: {
            type: 'not_found',
            message: 'Company not found',
          },
        });
      }
      return reply.send(company);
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

  fastify.post('/v1/admin/api-keys', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = createApiKeySchema.parse(request.body);
      const { key, apiKey } = await apiKeyService.createApiKey(
        body.companyId,
        body.name,
        body.expiresInDays
      );
      return reply.status(201).send({
        ...apiKey,
        key, // Only returned on creation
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

  fastify.get('/v1/admin/api-keys', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const query = request.query as { companyId?: string };
      const apiKeys = await apiKeyService.listApiKeys(query.companyId);
      return reply.send(apiKeys);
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

  fastify.delete('/v1/admin/api-keys/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const params = request.params as { id: string };
      await apiKeyService.deactivateApiKey(params.id);
      return reply.send({
        message: 'API key deactivated',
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

  fastify.get('/v1/admin/usage/:companyId', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const params = request.params as { companyId: string };
      const query = request.query as { days?: string };
      const days = query.days ? parseInt(query.days, 10) : undefined;
      
      const usage = await usageTracker.getUsage(params.companyId);
      const records = days
        ? await usageTracker.getUsageByTimeRange(params.companyId, days)
        : await usageTracker.getUsageByTimeRange(params.companyId, 30);

      return reply.send({
        summary: usage,
        records,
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

