import { FastifyRequest } from 'fastify';

/**
 * Extracts the client IP address from a Fastify request.
 * Handles proxies, load balancers, and X-Forwarded-For headers.
 * 
 * @param request - Fastify request object
 * @returns The client IP address, or '0.0.0.0' if unable to determine
 */
export function extractClientIp(request: FastifyRequest): string {
  // Check X-Forwarded-For header (most common for proxies/load balancers)
  const forwardedFor = request.headers['x-forwarded-for'];
  if (forwardedFor) {
    // X-Forwarded-For can contain multiple IPs: "client, proxy1, proxy2"
    // The first one is the original client IP
    const ips = Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor;
    const firstIp = ips.split(',')[0].trim();
    if (firstIp) {
      return firstIp;
    }
  }

  // Check X-Real-IP header (used by some proxies)
  const realIp = request.headers['x-real-ip'];
  if (realIp) {
    const ip = Array.isArray(realIp) ? realIp[0] : realIp;
    if (ip) {
      return ip.trim();
    }
  }

  // Check CF-Connecting-IP header (Cloudflare)
  const cfIp = request.headers['cf-connecting-ip'];
  if (cfIp) {
    const ip = Array.isArray(cfIp) ? cfIp[0] : cfIp;
    if (ip) {
      return ip.trim();
    }
  }

  // Fallback to socket remote address
  const socket = request.socket;
  if (socket?.remoteAddress) {
    return socket.remoteAddress;
  }

  // Last resort: check ip property (Fastify may set this)
  const ip = (request as any).ip;
  if (ip) {
    return ip;
  }

  return '0.0.0.0';
}



