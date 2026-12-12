import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { commentInputSchema } from '../shared/schemas.js';
import type { Comment } from '../shared/types.js';
import { isJson, requireSession, send } from './_lib/http.js';
import { getStore } from './_lib/store.js';

const markReadSchema = z.object({ action: z.literal('markRead') });

/** Comments live in their own key, so the supervisor can never overwrite the student's tasks. */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
    const session = requireSession(req, res);
    if (!session) return;
    if (!isJson(req)) return send(res, 415, { error: 'Send JSON' });

    const store = getStore();
    const comments = (await store.get<Comment[]>('tracker:comments')) ?? [];

    const mark = markReadSchema.safeParse(req.body);
    if (mark.success) {
      if (session.role !== 'student') return send(res, 403, { error: 'Only the student can mark comments read' });
      const updated = comments.map((c) => (c.author === 'supervisor' ? { ...c, readByStudent: true } : c));
      await store.set('tracker:comments', updated);
      return send(res, 200, { comments: updated });
    }

    const parsed = commentInputSchema.safeParse(req.body);
    if (!parsed.success) return send(res, 400, { error: 'Invalid comment' });
    if (comments.length >= 2000) return send(res, 400, { error: 'Too many comments' });

    const comment: Comment = {
      id: crypto.randomUUID(),
      targetType: parsed.data.targetType,
      targetId: parsed.data.targetId,
      author: session.role,
      text: parsed.data.text,
      createdAt: new Date().toISOString(),
      readByStudent: session.role === 'student',
    };
    const updated = [...comments, comment];
    await store.set('tracker:comments', updated);
    return send(res, 200, { comments: updated });
  } catch (e) {
    return send(res, 500, { error: (e as Error).message });
  }
}
