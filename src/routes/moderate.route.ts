import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { LLMGuardInputScanner } from '../scanners/llmGuardInputScanner';
import { PresidioScanner } from '../scanners/presidioScanner';
import { SecretsScanner } from '../scanners/secretsScanner';

const moderateSchema = z.object({
  text: z.string(),
  scanners: z
    .object({
      promptInjection: z.boolean().optional(),
      toxicity: z.boolean().optional(),
      pii: z.boolean().optional(),
      secrets: z.boolean().optional(),
    })
    .optional(),
});

export async function moderateRoute(fastify: FastifyInstance) {
  const inputScanner = new LLMGuardInputScanner();
  const presidioScanner = new PresidioScanner();
  const secretsScanner = new SecretsScanner();

  fastify.post('/v1/moderate', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = moderateSchema.parse(request.body);
      const { text, scanners } = body;

      const results: Array<{
        scanner: string;
        isSafe: boolean;
        violations: Array<{ type: string; severity: string; message: string }>;
        riskScore: number;
      }> = [];

      // Run selected scanners
      if (scanners?.promptInjection !== false) {
        const promptResult = await inputScanner.scan(text);
        results.push({
          scanner: 'prompt_injection',
          isSafe: promptResult.isSafe,
          violations: promptResult.violations,
          riskScore: promptResult.riskScore,
        });
      }

      if (scanners?.pii !== false) {
        const piiResult = await presidioScanner.scan(text);
        results.push({
          scanner: 'pii',
          isSafe: piiResult.isSafe,
          violations: piiResult.violations,
          riskScore: piiResult.riskScore,
        });
      }

      if (scanners?.secrets !== false) {
        const secretsResult = await secretsScanner.scan(text);
        results.push({
          scanner: 'secrets',
          isSafe: secretsResult.isSafe,
          violations: secretsResult.violations,
          riskScore: secretsResult.riskScore,
        });
      }

      const overallSafe = results.every((r) => r.isSafe);
      const overallRiskScore = results.reduce((sum, r) => sum + r.riskScore, 0);

      return reply.send({
        isSafe: overallSafe,
        riskScore: overallRiskScore,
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

