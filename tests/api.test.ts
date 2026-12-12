import { beforeEach, describe, expect, it } from 'vitest';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import authHandler from '../api/auth.js';
import dataHandler from '../api/data.js';
import commentsHandler from '../api/comments.js';
import { hashPassword, verifyPassword, createToken, verifyToken } from '../api/_lib/auth.js';
import { resetStoreForTests } from '../api/_lib/store.js';

interface Out { status: number; body: any; headers: Record<string, string> }

function call(handler: (q: VercelRequest, r: VercelResponse) => unknown, opts: {
  method: string; body?: unknown; cookie?: string; json?: boolean; ip?: string;
}): Promise<Out> {
  return new Promise((resolve) => {
    const out: Out = { status: 0, body: null, headers: {} };
    const req = {
      method: opts.method,
      body: opts.body,
      headers: {
        'content-type': opts.json === false ? 'text/plain' : 'application/json',
        cookie: opts.cookie ?? '',
        'x-forwarded-for': opts.ip ?? '1.1.1.1',
      },
      socket: { remoteAddress: '1.1.1.1' },
    } as unknown as VercelRequest;
    const res = {
      setHeader: (k: string, v: string) => { out.headers[k.toLowerCase()] = v; },
      status(code: number) { out.status = code; return res; },
      json(b: unknown) { out.body = b; resolve(out); return res; },
    } as unknown as VercelResponse;
    Promise.resolve(handler(req, res)).catch((e) => { out.status = 599; out.body = String(e); resolve(out); });
  });
}

const cookieOf = (o: Out) => (o.headers['set-cookie'] ?? '').split(';')[0]!;

async function login(username: string, password: string, ip = '9.9.9.9') {
  return call(authHandler, { method: 'POST', body: { action: 'login', username, password }, ip });
}

beforeEach(() => {
  process.env.SESSION_SECRET = 'test-secret-test-secret-123456';
  process.env.STUDENT_USERNAME = 'gavin';
  process.env.STUDENT_PASSWORD_HASH = hashPassword('student-pass-1');
  process.env.SUPERVISOR_USERNAME = 'maheshika';
  process.env.SUPERVISOR_PASSWORD_HASH = hashPassword('super-pass-12');
  delete process.env.UPSTASH_REDIS_REST_URL; delete process.env.KV_REST_API_URL;
  delete process.env.VERCEL;
  resetStoreForTests();
});

describe('password hashing and tokens', () => {
  it('verifies the right password only', () => {
    const h = hashPassword('abcdefgh');
    expect(verifyPassword('abcdefgh', h)).toBe(true);
    expect(verifyPassword('abcdefgx', h)).toBe(false);
    expect(verifyPassword('abcdefgh', undefined)).toBe(false);
    expect(h).not.toContain('abcdefgh');
  });
  it('rejects tampered and expired tokens', () => {
    const now = Math.floor(Date.now() / 1000);
    const t = createToken({ u: 'a', role: 'student', exp: now + 100 });
    expect(verifyToken(t)?.role).toBe('student');
    expect(verifyToken(t.replace(/.$/, (c) => (c === 'A' ? 'B' : 'A')))).toBeNull();
    const forged = Buffer.from(JSON.stringify({ u: 'a', role: 'student', exp: now + 100 })).toString('base64url') + '.' + t.split('.')[1];
    expect(verifyToken(forged === t ? 'x' : forged.replace('student', 'supervisor'))).toBeNull();
    expect(verifyToken(createToken({ u: 'a', role: 'student', exp: now - 5 }))).toBeNull();
  });
});

describe('plain passwords (simple setup)', () => {
  it('works with STUDENT_PASSWORD / SUPERVISOR_PASSWORD and no hashes', async () => {
    delete process.env.STUDENT_PASSWORD_HASH; delete process.env.SUPERVISOR_PASSWORD_HASH;
    process.env.STUDENT_PASSWORD = 'gavin123'; process.env.SUPERVISOR_PASSWORD = 'maheshika456';
    expect((await login('gavin', 'gavin123', '3.3.3.3')).body.role).toBe('student');
    expect((await login('maheshika', 'maheshika456', '3.3.3.3')).body.role).toBe('supervisor');
    expect((await login('gavin', 'gavin124', '3.3.3.3')).status).toBe(401);
    expect((await login('gavin', 'maheshika456', '3.3.3.3')).status).toBe(401);
    delete process.env.STUDENT_PASSWORD; delete process.env.SUPERVISOR_PASSWORD;
  });
  it('rejects an empty password when none is configured', async () => {
    delete process.env.STUDENT_PASSWORD_HASH; delete process.env.STUDENT_PASSWORD;
    expect((await login('gavin', '', '4.4.4.4')).status).toBe(401);
  });
});

describe('login', () => {
  it('logs both roles in with an httpOnly cookie', async () => {
    const s = await login('gavin', 'student-pass-1');
    expect(s.status).toBe(200);
    expect(s.body.role).toBe('student');
    expect(s.headers['set-cookie']).toMatch(/HttpOnly/);
    const v = await login('maheshika', 'super-pass-12');
    expect(v.body.role).toBe('supervisor');
  });
  it('rejects wrong credentials without saying which part was wrong', async () => {
    const a = await login('gavin', 'nope-nope-1');
    const b = await login('nobody', 'student-pass-1');
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body).toEqual(b.body);
  });
  it('does not allow an empty username to match an unset account', async () => {
    delete process.env.SUPERVISOR_USERNAME;
    const r = await login('', 'super-pass-12');
    expect(r.status).toBe(401);
  });
  it('blocks after too many attempts', async () => {
    let last = 0;
    for (let i = 0; i < 12; i++) last = (await login('gavin', 'wrong-pass-1', '7.7.7.7')).status;
    expect(last).toBe(429);
  });
  it('requires JSON bodies', async () => {
    const r = await call(authHandler, { method: 'POST', body: 'x', json: false });
    expect(r.status).toBe(415);
  });
});

describe('data permissions', () => {
  it('needs a session to read', async () => {
    expect((await call(dataHandler, { method: 'GET' })).status).toBe(401);
  });
  it('seeds the board on first read for both roles', async () => {
    const s = cookieOf(await login('gavin', 'student-pass-1'));
    const r = await call(dataHandler, { method: 'GET', cookie: s });
    expect(r.status).toBe(200);
    expect(r.body.tasks.length).toBe(21);
    expect(r.body.settings.targetPercent).toBe(60);
    const v = cookieOf(await login('maheshika', 'super-pass-12'));
    expect((await call(dataHandler, { method: 'GET', cookie: v })).body.role).toBe('supervisor');
  });
  it('lets the student save and the supervisor see it, but not edit', async () => {
    const s = cookieOf(await login('gavin', 'student-pass-1'));
    const v = cookieOf(await login('maheshika', 'super-pass-12'));
    const first = (await call(dataHandler, { method: 'GET', cookie: s })).body;
    const tasks = first.tasks.map((t: any, i: number) => (i === 0 ? { ...t, status: 'done', doneAt: new Date().toISOString() } : t));
    expect((await call(dataHandler, { method: 'PUT', cookie: s, body: { tasks } })).status).toBe(200);
    const seen = (await call(dataHandler, { method: 'GET', cookie: v })).body;
    expect(seen.tasks[0].status).toBe('done');
    const hack = await call(dataHandler, { method: 'PUT', cookie: v, body: { tasks: [] } });
    expect(hack.status).toBe(403);
    expect((await call(dataHandler, { method: 'GET', cookie: s })).body.tasks.length).toBe(21);
  });
  it('rejects invalid task data', async () => {
    const s = cookieOf(await login('gavin', 'student-pass-1'));
    const bad = await call(dataHandler, { method: 'PUT', cookie: s, body: { tasks: [{ id: 'x', title: '' }] } });
    expect(bad.status).toBe(400);
    const extra = await call(dataHandler, { method: 'PUT', cookie: s, body: { admin: true } });
    expect(extra.status).toBe(400);
  });
});

describe('comments', () => {
  it('supervisor can comment, student sees it unread then marks it read', async () => {
    const s = cookieOf(await login('gavin', 'student-pass-1'));
    const v = cookieOf(await login('maheshika', 'super-pass-12'));
    const c = await call(commentsHandler, { method: 'POST', cookie: v, body: { targetType: 'task', targetId: 't01', text: 'Good start' } });
    expect(c.status).toBe(200);
    expect(c.body.comments[0]).toMatchObject({ author: 'supervisor', readByStudent: false });
    const data = (await call(dataHandler, { method: 'GET', cookie: s })).body;
    expect(data.comments.length).toBe(1);
    expect((await call(commentsHandler, { method: 'POST', cookie: v, body: { action: 'markRead' } })).status).toBe(403);
    const m = await call(commentsHandler, { method: 'POST', cookie: s, body: { action: 'markRead' } });
    expect(m.body.comments[0].readByStudent).toBe(true);
  });
  it('rejects empty comments and anonymous users', async () => {
    const v = cookieOf(await login('maheshika', 'super-pass-12'));
    expect((await call(commentsHandler, { method: 'POST', cookie: v, body: { targetType: 'task', targetId: 't01', text: '  ' } })).status).toBe(400);
    expect((await call(commentsHandler, { method: 'POST', body: { targetType: 'task', targetId: 't01', text: 'hi' } })).status).toBe(401);
  });
});
