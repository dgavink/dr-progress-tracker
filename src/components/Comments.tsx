import { useState } from 'react';
import type { Comment } from '../../shared/types';

export default function Comments({ comments, onPost }: { comments: Comment[]; onPost: (text: string) => Promise<void> }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function post(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    setErr('');
    try {
      await onPost(text.trim());
      setText('');
    } catch (ex) {
      setErr((ex as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="comments">
      <h3>Comments</h3>
      {comments.length === 0 && <p className="muted">No comments yet.</p>}
      <ul>
        {comments.map((c) => (
          <li key={c.id} className={c.author}>
            <div className="comment-meta">
              {c.author === 'supervisor' ? 'Supervisor' : 'Student'} · {new Date(c.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
              {c.author === 'supervisor' && !c.readByStudent && <span className="badge new">new</span>}
            </div>
            <div className="comment-text">{c.text}</div>
          </li>
        ))}
      </ul>
      <form onSubmit={post} className="comment-form">
        <label className="sr-only" htmlFor="new-comment">Add a comment</label>
        <textarea id="new-comment" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} rows={2} placeholder="Write a comment…" />
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn" disabled={busy || !text.trim()}>{busy ? 'Posting…' : 'Add comment'}</button>
      </form>
    </div>
  );
}
