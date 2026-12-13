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

function hasValidApiKey(request: Request): boolean {
  const apiKey = process.env.API_KEY;
  return Boolean(apiKey) && request.headers.get('x-api-key') === apiKey;
}

export {
  cleanIp,
  getClientIp,
  hasValidApiKey,
  sendError
};
