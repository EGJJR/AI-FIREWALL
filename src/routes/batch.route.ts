import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { R2D2Redactor } from '../redaction/r2d2Redactor';
import { LLMGuardInputScanner } from '../scanners/llmGuardInputScanner';
import { PresidioScanner } from '../scanners/presidioScanner';
import { SecretsScanner } from '../scanners/secretsScanner';

const batchSchema = z.object({
  items: z.array(
    z.object({
      id: z.string().optional(),
      text: z.string(),
      contentType: z.string().optional(),
    })
  ),
  options: z
    .object({
      pii: z.boolean().optional().default(true),
      secrets: z.boolean().optional().default(true),
      promptInjection: z.boolean().optional().default(true),
      redact: z.boolean().optional().default(false),
    })
    .optional(),
});

// PERFORMANCE: Create singleton instances outside route handler
const inputScanner = new LLMGuardInputScanner();
const presidioScanner = new PresidioScanner();
const secretsScanner = new SecretsScanner();
// R2D2Redactor will be created lazily to avoid LocalProvider errors at module load
let redactor: R2D2Redactor | null = null;

function getRedactor(): R2D2Redactor {
  if (!redactor) {
    redactor = new R2D2Redactor();
  }
  return redactor;
}

export async function batchRoute(fastify: FastifyInstance) {

  fastify.post('/v1/batch/analyze', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = batchSchema.parse(request.body);
      const { items, options } = body;

      const opts = {
        pii: options?.pii ?? true,
        secrets: options?.secrets ?? true,
        promptInjection: options?.promptInjection ?? true,
        redact: options?.redact ?? false,
      };

      const results = await Promise.all(
        items.map(async (item) => {
          const violations: Array<{ type: string; severity: string; message: string }> = [];

          if (opts.pii) {
            const piiResult = await presidioScanner.scan(item.text);
            if (!piiResult.isSafe) {
              violations.push(...piiResult.violations);
            }
          }

          if (opts.secrets) {
            const secretsResult = await secretsScanner.scan(item.text);
            if (!secretsResult.isSafe) {
              violations.push(...secretsResult.violations);
            }
          }

          if (opts.promptInjection) {
            const injectionResult = await inputScanner.scan(item.text);
            if (!injectionResult.isSafe) {
              violations.push(...injectionResult.violations);
            }
          }

          const isSafe = violations.length === 0;
          const riskScore = violations.reduce((sum, v) => {
            const scores = { low: 1, medium: 2, high: 4, critical: 8 };
            return sum + (scores[v.severity as keyof typeof scores] || 0);
          }, 0);

          let sanitizedText: string | undefined;
          if (opts.redact && violations.length > 0) {
            const redactionResult = await getRedactor().redact(item.text);
            sanitizedText = redactionResult.sanitizedText;
          }

          return {
            id: item.id || `item-${Math.random().toString(36).substr(2, 9)}`,
            isSafe,
            riskScore,
            violations,
            sanitizedText: opts.redact ? sanitizedText : undefined,
            originalLength: item.text.length,
            sanitizedLength: sanitizedText?.length || item.text.length,
          };
        })
      );

      const summary = {
        total: results.length,
        safe: results.filter((r) => r.isSafe).length,
        unsafe: results.filter((r) => !r.isSafe).length,
        averageRiskScore: results.reduce((sum, r) => sum + r.riskScore, 0) / results.length,
        totalViolations: results.reduce((sum, r) => sum + r.violations.length, 0),
      };

      return reply.send({
        summary,
        results,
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

