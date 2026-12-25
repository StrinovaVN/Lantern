import { timingSafeEqual } from 'node:crypto';
import { status, type Server } from 'elysia';

function cleanIp(ip: string | null): string {
  if (!ip) return 'unknown';
  if (ip.includes(',')) return cleanIp(ip.split(',')[0].trim());

  const ipv4Mapped = ip.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (ipv4Mapped) return ipv4Mapped[1];

  return ip;
}

function getClientIp(request: Request, server: Server | null): string {
  const headersToCheck = ['cf-connecting-ip', 'x-forwarded-for'];

  for (const header of headersToCheck) {
    const headerValue = request.headers.get(header);
    if (headerValue) return cleanIp(headerValue);
  }

  return cleanIp(server?.requestIP(request)?.address || null);
}

function sendError(message: string, statusCode: number = 500) {
  return status(statusCode, {
    success: false,
    error: message
  });
}

function matchesKey(value: string | null, secret: string | undefined): boolean {
  if (!value || !secret?.trim()) return false;

  const supplied = Buffer.from(value);
  const expected = Buffer.from(secret);

  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

function requireAccessKey({ request }: { request: Request }) {
  if (!matchesKey(request.headers.get('x-access-key'), process.env.ACCESS_KEY)) {
    return status(401, { error: 'Unauthorized.' });
  }
}

function hasValidRateLimitKey(request: Request): boolean {
  return matchesKey(request.headers.get('x-rate-limit-key'), process.env.RATE_LIMIT_KEY);
}

export {
  cleanIp,
  getClientIp,
  hasValidRateLimitKey,
  requireAccessKey,
  sendError
};
