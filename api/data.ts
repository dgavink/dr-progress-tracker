import type { VercelRequest, VercelResponse } from '@vercel/node';
import { SEED_SETTINGS, SEED_TASKS } from '../shared/seed.js';
import { putDataSchema } from '../shared/schemas.js';
import type { Comment, LogEntry, Settings, Task, TrackerData } from '../shared/types.js';
import { isJson, requireSession, send } from './_lib/http.js';
import { getStore } from './_lib/store.js';

export async function loadData(): Promise<TrackerData> {
  const store = getStore();
  let tasks = await store.get<Task[]>('tracker:tasks');
  let settings = await store.get<Settings>('tracker:settings');
  if (!tasks) {
    tasks = SEED_TASKS;
    await store.set('tracker:tasks', tasks);
  }
  if (!settings) {
    settings = SEED_SETTINGS;
    await store.set('tracker:settings', settings);
  }
  const logs = (await store.get<LogEntry[]>('tracker:logs')) ?? [];
  const comments = (await store.get<Comment[]>('tracker:comments')) ?? [];
  return { tasks, logs, comments, settings };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method === 'GET') {
      const session = requireSession(req, res);
      if (!session) return;
      return send(res, 200, { role: session.role, ...(await loadData()) });
    }
    if (req.method === 'PUT') {
      // Only the student account may change tasks, logs or settings.
      const session = requireSession(req, res, ['student']);
      if (!session) return;
      if (!isJson(req)) return send(res, 415, { error: 'Send JSON' });
      const parsed = putDataSchema.safeParse(req.body);
      if (!parsed.success) return send(res, 400, { error: 'Invalid data', details: parsed.error.issues.slice(0, 5) });
      const store = getStore();
      if (parsed.data.tasks) await store.set('tracker:tasks', parsed.data.tasks);
      if (parsed.data.logs) await store.set('tracker:logs', parsed.data.logs);
      if (parsed.data.settings) await store.set('tracker:settings', parsed.data.settings);
      return send(res, 200, { ok: true });
    }
    return send(res, 405, { error: 'Method not allowed' });
  } catch (e) {
    return send(res, 500, { error: (e as Error).message });
  }
}
