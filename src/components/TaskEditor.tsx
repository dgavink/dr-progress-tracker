import { useEffect, useRef, useState } from 'react';
import { OBJECTIVES, STATUSES, STATUS_LABEL } from '../../shared/types';
import type { Comment, Objective, Role, Status, Task } from '../../shared/types';
import Comments from './Comments';

interface Props {
  task: Task;
  role: Role;
  isNew: boolean;
  comments: Comment[];
  onSave: (t: Task) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
  onComment: (text: string) => Promise<void>;
}

export function withStatus(t: Task, status: Status): Task {
  const now = new Date().toISOString();
  const next: Task = { ...t, status, updatedAt: now };
  if (status === 'done') next.doneAt = t.doneAt ?? now;
  else delete next.doneAt;
  return next;
}

export default function TaskEditor({ task, role, isNew, comments, onSave, onDelete, onClose, onComment }: Props) {
  const [t, setT] = useState<Task>(task);
  const readOnly = role !== 'student';
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  const set = <K extends keyof Task>(k: K, v: Task[K]) => setT((p) => ({ ...p, [k]: v }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!t.title.trim()) return;
    const base = withStatus({ ...t, title: t.title.trim() }, t.status);
    onSave({ ...base, doneAt: t.status === 'done' ? t.doneAt ?? base.doneAt : undefined });
  }

  return (
    <dialog ref={ref} className="modal" onClose={onClose} aria-label="Task details">
      <form onSubmit={submit} className="stack">
        <h2>{isNew ? 'New task' : readOnly ? 'Task' : 'Edit task'}</h2>
        <fieldset disabled={readOnly}>
          <label>Title
            <input value={t.title} onChange={(e) => set('title', e.target.value)} maxLength={200} required autoFocus={!readOnly} />
          </label>
          <div className="grid2">
            <label>Objective
              <select value={t.objective} onChange={(e) => set('objective', e.target.value as Objective)}>
                {OBJECTIVES.map((o) => <option key={o}>{o}</option>)}
              </select>
            </label>
            <label>Status
              <select value={t.status} onChange={(e) => set('status', e.target.value as Status)}>
                {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
              </select>
            </label>
            <label>Due date
              <input type="date" value={t.due} onChange={(e) => set('due', e.target.value)} />
            </label>
            <label>Estimated hours
              <input type="number" min={0} max={1000} step={0.5} value={t.estHours} onChange={(e) => set('estHours', Number(e.target.value))} />
            </label>
            <label>Hours spent
              <input type="number" min={0} max={1000} step={0.5} value={t.spentHours} onChange={(e) => set('spentHours', Number(e.target.value))} />
            </label>
          </div>
          <label>Notes
            <textarea rows={4} value={t.notes} onChange={(e) => set('notes', e.target.value)} maxLength={4000} />
          </label>
        </fieldset>
        <div className="row">
          {!readOnly && <button className="btn primary">{isNew ? 'Add task' : 'Save'}</button>}
          <button type="button" className="btn" onClick={() => ref.current?.close()}>{readOnly ? 'Close' : 'Cancel'}</button>
          {!readOnly && !isNew && (
            <button type="button" className="btn danger push" onClick={() => window.confirm('Delete this task?') && onDelete(t.id)}>Delete</button>
          )}
        </div>
      </form>
      {!isNew && <Comments comments={comments} onPost={onComment} />}
    </dialog>
  );
}
