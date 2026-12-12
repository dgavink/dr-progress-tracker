// Local development API: runs the same handlers Vercel runs, on http://localhost:3001.
import http from 'node:http';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import auth from './api/auth.js';
import data from './api/data.js';
import comments from './api/comments.js';

try {
  process.loadEnvFile('.env');
} catch {
  console.warn('No .env file found. Copy .env.example to .env first (see README).');
}
process.env.DEV_STORE_FILE ??= '.data/dev-store.json';

const routes: Record<string, (q: VercelRequest, r: VercelResponse) => unknown> = {
  '/api/auth': auth,
  '/api/data': data,
  '/api/comments': comments,
};

http
  .createServer(async (nodeReq, nodeRes) => {
    const path = (nodeReq.url ?? '').split('?')[0]!;
    const handler = routes[path];
    if (!handler) {
      nodeRes.statusCode = 404;
      return void nodeRes.end('Not found');
    }
    const chunks: Buffer[] = [];
    for await (const c of nodeReq) chunks.push(c as Buffer);
    const raw = Buffer.concat(chunks).toString('utf8');
    let body: unknown = raw;
    try {
      body = raw ? JSON.parse(raw) : undefined;
    } catch {
      /* leave as text */
    }
    const req = Object.assign(nodeReq, { body }) as unknown as VercelRequest;
    const res = nodeRes as unknown as VercelResponse & { statusCode: number };
    res.status = (code: number) => {
      res.statusCode = code;
      return res;
    };
    res.json = (payload: unknown) => {
      nodeRes.setHeader('Content-Type', 'application/json');
      nodeRes.end(JSON.stringify(payload));
      return res;
    };
    await handler(req, res);
  })
  .listen(3001, () => console.log('API on http://localhost:3001'));
