import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { ChatCompletionRequest, ChatCompletionResponse } from '../types';
import { PolicyEngine } from '../middleware/policyEngine';
import { ProviderRouter } from '../providers/providerRouter';
import { LLMGuardOutputScanner } from '../scanners/llmGuardOutputScanner';
import { R2D2DeRedactor } from '../redaction/r2d2DeRedactor';
import { AsyncAuditLogger } from '../logging/asyncAuditLogger';
import { authenticateRequest } from '../middleware/auth';
import { CompanyRateLimiter } from '../middleware/companyRateLimiter';
import { UsageTrackingService } from '../services/usageTrackingService';
import { randomBytes } from 'crypto';
import { extractClientIp } from '../utils/ipExtractor';

const chatCompletionSchema = z.object({
  model: z.string().optional(),
  messages: z.array(
    z.object({
      role: z.enum(['system', 'user', 'assistant']),
      content: z.string(),
    })
  ),
  temperature: z.number().min(0).max(2).optional(),
  max_tokens: z.number().positive().optional(),
  provider: z.enum(['openai', 'anthropic', 'local']).optional(),
  stream: z.boolean().optional(),
});

// PERFORMANCE: Create singleton instances outside route handler
const policyEngine = new PolicyEngine();
const providerRouter = new ProviderRouter();
const outputScanner = new LLMGuardOutputScanner();
const deRedactor = new R2D2DeRedactor();
const auditLogger = new AsyncAuditLogger(); // Use async logger
const rateLimiter = new CompanyRateLimiter();
const usageTracker = new UsageTrackingService();

export async function completionsRoute(fastify: FastifyInstance) {

  fastify.post('/v1/chat/completions', async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();
    const requestId = randomBytes(16).toString('hex');

    try {
      // Authenticate request
      const company = await authenticateRequest(request, reply);
      if (!company) {
        return; // authenticateRequest already sent error response
      }

      // Check rate limit
      const rateLimitOk = await rateLimiter.checkLimit(company, request, reply);
      if (!rateLimitOk) {
        return; // rateLimiter already sent error response
      }

      // Validate request schema
      const body = chatCompletionSchema.parse(request.body);
      const chatRequest: ChatCompletionRequest = body;

      // Policy validation and redaction
      const validation = await policyEngine.validateRequest(chatRequest);
      if (!validation.isValid) {
        // Non-blocking audit log (no await)
        auditLogger.log({
          timestamp: Date.now(),
          requestId,
          companyId: company.id,
          endpoint: '/v1/chat/completions',
          sanitizedInput: JSON.stringify(chatRequest.messages),
          violations: validation.violations.map((v) => ({
            type: v.type,
            severity: 'high' as const,
            message: v.message,
          })),
          provider: chatRequest.provider || 'openai',
          model: chatRequest.model || 'unknown',
          responseTime: Date.now() - startTime,
          sourceIp: extractClientIp(request),
        });

        return reply.status(400).send({
          error: {
            type: 'policy_violation',
            message: 'Request violates security policies',
            violations: validation.violations,
          },
        });
      }

      const sanitizedRequest = validation.sanitizedRequest!;

      // Route to provider
      const response = await providerRouter.route(sanitizedRequest);

      // Extract response content
      const responseContent = response.choices[0]?.message?.content || '';

      // Scan output
      const outputScan = await outputScanner.scan(responseContent);
      if (!outputScan.isSafe) {
        // Non-blocking audit log (no await)
        auditLogger.log({
          timestamp: Date.now(),
          requestId,
          companyId: company.id,
          endpoint: '/v1/chat/completions',
          sanitizedInput: JSON.stringify(sanitizedRequest.messages),
          sanitizedOutput: responseContent,
          violations: outputScan.violations,
          provider: chatRequest.provider || 'openai',
          model: response.model,
          tokensUsed: response.usage?.total_tokens,
          responseTime: Date.now() - startTime,
          sourceIp: extractClientIp(request),
        });

        return reply.status(400).send({
          error: {
            type: 'output_violation',
            message: 'Response violates security policies',
            violations: outputScan.violations,
          },
        });
      }

      // De-redact response
      const deRedactedContent = await deRedactor.deRedact(responseContent);
      const deRedactedResponse: ChatCompletionResponse = {
        ...response,
        choices: [
          {
            ...response.choices[0],
            message: {
              ...response.choices[0].message,
              content: deRedactedContent,
            },
          },
        ],
      };

      // Track usage (catch errors to prevent request failure)
      const tokensUsed = response.usage?.total_tokens || 0;
      try {
        await usageTracker.trackUsage(
          company.id,
          requestId,
          '/v1/chat/completions',
          tokensUsed,
          response.model
        );
      } catch (usageError: any) {
        fastify.log.warn(`Failed to track usage for company ${company.id}: ${usageError.message}`);
        // Continue even if usage tracking fails
      }

      // Log successful request (non-blocking, no await)
      auditLogger.log({
        timestamp: Date.now(),
        requestId,
        companyId: company.id,
        endpoint: '/v1/chat/completions',
        sanitizedInput: JSON.stringify(sanitizedRequest.messages),
        sanitizedOutput: responseContent,
        violations: [],
        provider: chatRequest.provider || 'openai',
        model: response.model,
        tokensUsed,
        responseTime: Date.now() - startTime,
        sourceIp: extractClientIp(request),
      });

      return reply.send(deRedactedResponse);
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
}

