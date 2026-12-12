import crypto from 'node:crypto';
import type { VercelRequest } from '@vercel/node';
import type { Role } from '../../shared/types.js';

export const COOKIE = 'dr_session';
export const SESSION_SECONDS = 7 * 24 * 3600;

export interface Session {
  u: string;
  role: Role;
  exp: number; // unix seconds
}

/** Password hash format: scrypt:<saltHex>:<hashHex>. Generate with `npm run hash -- "password"`. */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 32);
  return `scrypt:${salt.toString('hex')}:${hash.toString('hex')}`;
}

export function verifyPassword(password: string, stored: string | undefined): boolean {
  const parts = (stored ?? '').split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    // Do equal work for a missing or bad hash so timing does not reveal anything.
    crypto.scryptSync(password, 'dummy-salt-value', 32);
    return false;
  }
  const salt = Buffer.from(parts[1]!, 'hex');
  const expected = Buffer.from(parts[2]!, 'hex');
  const actual = crypto.scryptSync(password, salt, expected.length || 32);
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

const b64 = (b: Buffer | string) => Buffer.from(b).toString('base64url');

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error('SESSION_SECRET must be set (at least 16 characters).');
  return s;
}

export function createToken(session: Session): string {
  const body = b64(JSON.stringify(session));
  const sig = b64(crypto.createHmac('sha256', secret()).update(body).digest());
  return `${body}.${sig}`;
}

export function verifyToken(token: string | undefined): Session | null {
  if (!token) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = crypto.createHmac('sha256', secret()).update(body).digest();
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  try {
    const s = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Session;
    if (typeof s.exp !== 'number' || s.exp < Date.now() / 1000) return null;
    if (s.role !== 'student' && s.role !== 'supervisor') return null;
    return s;
  } catch {
    return null;
  }
}

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of (header ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export function getSession(req: VercelRequest): Session | null {
  return verifyToken(parseCookies(req.headers.cookie)[COOKIE]);
}

export function sessionCookie(token: string, maxAge = SESSION_SECONDS): string {
  const secure = process.env.VERCEL || process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${COOKIE}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export interface UserConfig {
  username: string;
  hash: string | undefined; // optional scrypt hash (more secure); used when set
  password: string | undefined; // plain password from the environment (simplest option)
  role: Role;
}

const digest = (s: string) => crypto.createHash('sha256').update(s).digest();

/** Check a password against a user's hash (if set) or plain password. A missing user still does the same work. */
export function checkPassword(password: string, user: UserConfig | undefined): boolean {
  if (user?.hash) return verifyPassword(password, user.hash);
  const expected = user?.password;
  // Compare fixed-length digests in constant time, so length and content do not leak.
  const same = crypto.timingSafeEqual(digest(password), digest(expected ?? ''));
  return Boolean(expected) && same;
}

export function configuredUsers(): UserConfig[] {
  return [
    { username: process.env.STUDENT_USERNAME ?? '', hash: process.env.STUDENT_PASSWORD_HASH, password: process.env.STUDENT_PASSWORD, role: 'student' },
    { username: process.env.SUPERVISOR_USERNAME ?? '', hash: process.env.SUPERVISOR_PASSWORD_HASH, password: process.env.SUPERVISOR_PASSWORD, role: 'supervisor' },
  ];
}
