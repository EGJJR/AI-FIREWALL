import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { LLMGuardInputScanner } from '../scanners/llmGuardInputScanner';
import { PresidioScanner } from '../scanners/presidioScanner';
import { SecretsScanner } from '../scanners/secretsScanner';
import { R2D2Redactor } from '../redaction/r2d2Redactor';
import { AsyncAuditLogger } from '../logging/asyncAuditLogger';
import { randomBytes } from 'crypto';
import { extractClientIp } from '../utils/ipExtractor';

const analyzeSchema = z.object({
  text: z.string(),
  contentType: z.enum(['email', 'document', 'chat', 'api_request', 'log', 'other']).optional().default('other'),
  context: z.string().optional(),
  scanOptions: z
    .object({
      pii: z.boolean().optional().default(true),
      phi: z.boolean().optional().default(true),
      secrets: z.boolean().optional().default(true),
      promptInjection: z.boolean().optional().default(true),
      toxicity: z.boolean().optional().default(false),
      redact: z.boolean().optional().default(false),
    })
    .optional(),
});

// PERFORMANCE: Create singleton instances
const inputScanner = new LLMGuardInputScanner();
const presidioScanner = new PresidioScanner();
const secretsScanner = new SecretsScanner();
const redactor = new R2D2Redactor();
const auditLogger = new AsyncAuditLogger(); // Use async logger

export async function analyzeRoute(fastify: FastifyInstance) {

  fastify.post('/v1/analyze', async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = Date.now();
    const requestId = randomBytes(16).toString('hex');

    try {
      const body = analyzeSchema.parse(request.body);
      const { text, contentType, scanOptions } = body;

      const options = {
        pii: scanOptions?.pii ?? true,
        phi: scanOptions?.phi ?? true,
        secrets: scanOptions?.secrets ?? true,
        promptInjection: scanOptions?.promptInjection ?? true,
        toxicity: scanOptions?.toxicity ?? false,
        redact: scanOptions?.redact ?? false,
      };

      const results: Array<{
        scanner: string;
        isSafe: boolean;
        violations: Array<{ type: string; severity: string; message: string; position?: number }>;
        riskScore: number;
      }> = [];

      const allViolations: Array<{ type: string; severity: string; message: string }> = [];

      // Run scanners
      if (options.pii || options.phi) {
        const piiResult = await presidioScanner.scan(text);
        results.push({
          scanner: 'pii',
          isSafe: piiResult.isSafe,
          violations: piiResult.violations,
          riskScore: piiResult.riskScore,
        });
        allViolations.push(...piiResult.violations);
      }

      if (options.secrets) {
        const secretsResult = await secretsScanner.scan(text);
        results.push({
          scanner: 'secrets',
          isSafe: secretsResult.isSafe,
          violations: secretsResult.violations,
          riskScore: secretsResult.riskScore,
        });
        allViolations.push(...secretsResult.violations);
      }

      if (options.promptInjection) {
        const injectionResult = await inputScanner.scan(text);
        results.push({
          scanner: 'prompt_injection',
          isSafe: injectionResult.isSafe,
          violations: injectionResult.violations,
          riskScore: injectionResult.riskScore,
        });
        allViolations.push(...injectionResult.violations);
      }

      const overallSafe = results.every((r) => r.isSafe);
      const overallRiskScore = results.reduce((sum, r) => sum + r.riskScore, 0);

      // Redact if requested (always redact when requested, even with 0 violations)
      let sanitizedText: string | undefined;
      let redactionTokens: any[] = [];
      if (options.redact) {
        const redactionResult = await redactor.redact(text);
        sanitizedText = redactionResult.sanitizedText;
        redactionTokens = redactionResult.tokens;
      }

      // Log the analysis (non-blocking, no await)
      // Store redaction count and mark violations as redacted
      const redactionCount = options.redact ? redactionTokens.length : 0;
      const violationsWithRedactionInfo = allViolations.map((v) => ({
        type: v.type,
        severity: v.severity as 'low' | 'medium' | 'high' | 'critical',
        message: v.message,
        redacted: options.redact && redactionCount > 0, // Mark as redacted if redaction was performed
        // Store redaction count in metadata for frontend to use
        _redactionCount: redactionCount, // Internal field for counting
      }));

      auditLogger.log({
        timestamp: Date.now(),
        requestId,
        endpoint: '/v1/analyze',
        sanitizedInput: sanitizedText || text,
        violations: violationsWithRedactionInfo,
        provider: 'analysis',
        model: contentType || 'analysis', // Use 'analysis' instead of 'unknown' for better display
        tokensUsed: undefined, // Analyze endpoint doesn't use LLM tokens
        responseTime: Date.now() - startTime,
        sourceIp: extractClientIp(request),
      });

      return reply.send({
        isSafe: overallSafe,
        riskScore: overallRiskScore,
        contentType,
        results,
        redacted: options.redact ? sanitizedText : undefined,
        redactionTokens: options.redact ? redactionTokens : undefined,
        recommendations: overallSafe
          ? []
          : [
              'Content contains sensitive information',
              'Consider redacting PII before processing',
              'Review violations for compliance requirements',
            ],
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
}

