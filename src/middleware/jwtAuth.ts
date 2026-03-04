import { FastifyRequest, FastifyReply } from 'fastify';
import { AuthService } from '../services/authService';

// Extend FastifyRequest to include user info
declare module 'fastify' {
  interface FastifyRequest {
    userId?: string;
    companyId?: string;
  }
}

export async function authenticateJWT(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<{ userId: string; companyId: string } | null> {
  const authService = new AuthService();

  // Get token from header
  const authHeader = request.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    reply.status(401).send({
      error: {
        type: 'authentication_required',
        message: 'Authentication required. Provide JWT token via Authorization: Bearer <token>',
      },
    });
    return null;
  }

  const token = authHeader.substring(7);
  const decoded = authService.verifyToken(token);

  if (!decoded) {
    reply.status(401).send({
      error: {
        type: 'invalid_token',
        message: 'Invalid or expired token',
      },
    });
    return null;
  }

  // Attach to request
  request.userId = decoded.userId;
  request.companyId = decoded.companyId;

  return decoded;
}

