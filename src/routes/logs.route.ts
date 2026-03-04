import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { AuditLogger } from '../logging/auditLogger';

const querySchema = z.object({
  limit: z.string().transform(Number).pipe(z.number().min(1).max(1000)).optional().default('100'),
  offset: z.string().transform(Number).pipe(z.number().min(0)).optional().default('0'),
  userId: z.string().optional(),
  companyId: z.string().optional(),
  startTime: z.string().transform(Number).pipe(z.number().positive()).optional(),
  endTime: z.string().transform(Number).pipe(z.number().positive()).optional(),
});

export async function logsRoute(fastify: FastifyInstance) {
  const auditLogger = new AuditLogger();

  fastify.get('/v1/logs', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const query = querySchema.parse(request.query);

      const logs = await auditLogger.getLogs(
        query.limit,
        query.offset,
        query.userId,
        query.companyId,
        query.startTime,
        query.endTime
      );

      return reply.send({
        logs,
        count: logs.length,
        limit: query.limit,
        offset: query.offset,
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({
          error: {
            type: 'validation_error',
            message: 'Invalid query parameters',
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

  fastify.get('/v1/logs/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const params = request.params as { id: string };
      const log = await auditLogger.getLogById(params.id);

      if (!log) {
        return reply.status(404).send({
          error: {
            type: 'not_found',
            message: 'Log not found',
          },
        });
      }

      return reply.send(log);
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

