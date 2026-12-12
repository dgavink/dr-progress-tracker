import type { Comment, LogEntry, Role, Settings, Task, TrackerData } from '../shared/types';

export interface Me { username: string; role: Role }
export type Loaded = TrackerData & { role: Role };

async function req<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error((body as { error?: string }).error ?? `Request failed (${res.status})`), { status: res.status });
  return body as T;
}

export const api = {
  me: () => req<Me>('/api/auth'),
  login: (username: string, password: string) =>
    req<Me>('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'login', username, password }) }),
  logout: () => req<{ ok: true }>('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'logout' }) }),
  load: () => req<Loaded>('/api/data'),
  save: (patch: { tasks?: Task[]; logs?: LogEntry[]; settings?: Settings }) =>
    req<{ ok: true }>('/api/data', { method: 'PUT', body: JSON.stringify(patch) }),
  addComment: (targetType: 'task' | 'log', targetId: string, text: string) =>
    req<{ comments: Comment[] }>('/api/comments', { method: 'POST', body: JSON.stringify({ targetType, targetId, text }) }),
  markRead: () => req<{ comments: Comment[] }>('/api/comments', { method: 'POST', body: JSON.stringify({ action: 'markRead' }) }),
};
