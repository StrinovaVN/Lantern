import { isIP } from 'node:net';
import { cleanIp, hasValidRateLimitKey } from '@/elysia/middlewares/addCustomMethods';

export default function createRateLimiter() {
  const limit = Number(process.env.RATE_LIMITER?.trim() || '1');
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new Error('RATE_LIMITER must be a positive integer (requests per second).');
  }

  const proxies = (process.env.RATE_LIMIT_TRUSTED_PROXIES ?? '').split(',')
    .map(address => address.trim()).filter(Boolean).map(cleanIp);
  const trustedProxies = new Set(proxies);
  const counts = new Map<string, number>();
  let resetAt = 0;

  return function isRateLimited(request: Request, peer: string | null) {
    if (hasValidRateLimitKey(request)) return false;
    if (request.method === 'GET' && request.headers.get('upgrade')?.toLowerCase() === 'websocket') {
      const { pathname } = new URL(request.url);
      if (pathname === '/socket' || pathname === '/socket/') return false;
    }

    let ip = cleanIp(peer);
    if (trustedProxies.has(ip)) {
      // The immediate proxy appends or overwrites the last X-Forwarded-For address.
      const forwarded = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim();
      if (forwarded && isIP(forwarded)) ip = cleanIp(forwarded);
    }

    const now = performance.now();
    if (now >= resetAt) {
      counts.clear();
      resetAt = now + 1000;
    }

    const count = counts.get(ip) ?? 0;
    if (count >= limit) return true;
    counts.set(ip, count + 1);

    return false;
  };
}
