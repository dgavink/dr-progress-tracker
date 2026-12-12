import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSession } from './auth.js';
import type { Session } from './auth.js';
import type { Role } from '../../shared/types.js';

export function send(res: VercelResponse, status: number, body: unknown): void {
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json(body);
}

/** Writes must be JSON: this blocks plain cross-site form posts as an extra CSRF guard. */
export function isJson(req: VercelRequest): boolean {
  return String(req.headers['content-type'] ?? '').toLowerCase().includes('application/json');
}

export function requireSession(req: VercelRequest, res: VercelResponse, roles?: Role[]): Session | null {
  let session: Session | null = null;
  try {
    session = getSession(req);
  } catch (e) {
    send(res, 500, { error: (e as Error).message });
    return null;
  }
  if (!session) {
    send(res, 401, { error: 'Not signed in' });
    return null;
  }
  if (roles && !roles.includes(session.role)) {
    send(res, 403, { error: 'Your account is not allowed to do this' });
    return null;
  }
  return session;
}

export function clientIp(req: VercelRequest): string {
  const xf = req.headers['x-forwarded-for'];
  const first = (Array.isArray(xf) ? xf[0] : xf)?.split(',')[0]?.trim();
  return first || req.socket?.remoteAddress || 'unknown';
}
