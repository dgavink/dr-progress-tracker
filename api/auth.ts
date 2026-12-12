import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import {
  checkPassword, configuredUsers, createToken, getSession, sessionCookie, SESSION_SECONDS,
} from './_lib/auth.js';
import { clientIp, isJson, send } from './_lib/http.js';
import { getStore } from './_lib/store.js';

const MAX_ATTEMPTS = 10;
const WINDOW_SECONDS = 15 * 60;

const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('login'), username: z.string().max(100), password: z.string().max(200) }),
  z.object({ action: z.literal('logout') }),
]);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method === 'GET') {
      const s = getSession(req);
      return s ? send(res, 200, { username: s.u, role: s.role }) : send(res, 401, { error: 'Not signed in' });
    }
    if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
    if (!isJson(req)) return send(res, 415, { error: 'Send JSON' });

    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return send(res, 400, { error: 'Bad request' });

    if (parsed.data.action === 'logout') {
      res.setHeader('Set-Cookie', sessionCookie('', 0));
      return send(res, 200, { ok: true });
    }

    const attempts = await getStore().incr(`rl:login:${clientIp(req)}`, WINDOW_SECONDS);
    if (attempts > MAX_ATTEMPTS) return send(res, 429, { error: 'Too many attempts. Try again in 15 minutes.' });

    const { username, password } = parsed.data;
    const users = configuredUsers();
    const match = users.find((u) => u.username && u.username === username);
    // Always run the password check so a wrong username takes as long as a wrong password.
    const ok = checkPassword(password, match);
    if (!match || !ok) return send(res, 401, { error: 'Wrong username or password' });

    const token = createToken({ u: match.username, role: match.role, exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS });
    res.setHeader('Set-Cookie', sessionCookie(token));
    return send(res, 200, { username: match.username, role: match.role });
  } catch (e) {
    return send(res, 500, { error: (e as Error).message });
  }
}
