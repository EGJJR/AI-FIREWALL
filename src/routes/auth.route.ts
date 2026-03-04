import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { AuthService } from '../services/authService';

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  companyName: z.string().min(1),
  useCase: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export async function authRoute(fastify: FastifyInstance) {
  const authService = new AuthService();

  // Register
  fastify.post('/api/auth/register', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = registerSchema.parse(request.body);
      const result = await authService.register(
        body.email,
        body.password,
        body.companyName,
        body.useCase
      );

      return reply.status(201).send({
        user: {
          id: result.user.id,
          email: result.user.email,
          companyId: result.user.companyId,
        },
        company: {
          id: result.company.id,
          name: result.company.name,
          email: result.company.email,
          tier: result.company.tier,
        },
        apiKey: result.apiKey, // Only shown once!
        token: result.token,
        message: 'Account created successfully. Save your API key!',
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

      const errorMessage = error.message || 'Registration failed';
      fastify.log.error(error, 'Registration error');
      return reply.status(400).send({
        error: {
          type: 'registration_error',
          message: errorMessage,
        },
      });
    }
  });

  // Login
  fastify.post('/api/auth/login', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = loginSchema.parse(request.body);
      const result = await authService.login(body.email, body.password);

      return reply.send({
        user: {
          id: result.user.id,
          email: result.user.email,
          companyId: result.user.companyId,
        },
        company: {
          id: result.company.id,
          name: result.company.name,
          email: result.company.email,
          tier: result.company.tier,
        },
        token: result.token,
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

      fastify.log.error(error, 'Login error');
      return reply.status(401).send({
        error: {
          type: 'authentication_error',
          message: error.message || 'Invalid email or password',
        },
      });
    }
  });

  // Get current user
  fastify.get('/api/auth/me', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const authHeader = request.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return reply.status(401).send({
          error: {
            type: 'authentication_required',
            message: 'Authentication required',
          },
        });
      }

      const token = authHeader.substring(7);
      const authService = new AuthService();
      const decoded = authService.verifyToken(token);

      if (!decoded) {
        return reply.status(401).send({
          error: {
            type: 'invalid_token',
            message: 'Invalid or expired token',
          },
        });
      }

      const user = await authService.getUserById(decoded.userId);
      if (!user) {
        return reply.status(404).send({
          error: {
            type: 'not_found',
            message: 'User not found',
          },
        });
      }

      // Get company using ApiKeyService
      const { ApiKeyService } = await import('../services/apiKeyService');
      const apiKeyService = new ApiKeyService();
      const company = await apiKeyService.getCompany(user.companyId);

      return reply.send({
        user: {
          id: user.id,
          email: user.email,
          companyId: user.companyId,
          createdAt: user.createdAt,
        },
        company: company
          ? {
              id: company.id,
              name: company.name,
              email: company.email,
              tier: company.tier,
            }
          : null,
      });
    } catch (error: any) {
      fastify.log.error(error, 'Get current user error');
      return reply.status(500).send({
        error: {
          type: 'internal_error',
          message: error.message || 'Internal server error',
        },
      });
    }
  });

  // Logout (client-side, but we can invalidate tokens if needed)
  fastify.post('/api/auth/logout', async (_request: FastifyRequest, reply: FastifyReply) => {
    // In a stateless JWT system, logout is handled client-side
    // You could implement token blacklisting here if needed
    return reply.send({
      message: 'Logged out successfully',
    });
  });
}

