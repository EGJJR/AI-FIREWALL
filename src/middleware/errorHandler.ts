import { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';

export function errorHandler(error: FastifyError, request: FastifyRequest, reply: FastifyReply) {
  request.log.error(error);

  if (error instanceof ZodError) {
    return reply.status(400).send({
      error: {
        type: 'validation_error',
        message: 'Validation failed',
        details: error.errors,
      },
    });
  }

  if (error.validation) {
    return reply.status(400).send({
      error: {
        type: 'validation_error',
        message: error.message,
      },
    });
  }

  const statusCode = error.statusCode || 500;
  const message = error.message || 'Internal Server Error';

  return reply.status(statusCode).send({
    error: {
      type: statusCode === 500 ? 'internal_error' : 'request_error',
      message,
    },
  });
}
