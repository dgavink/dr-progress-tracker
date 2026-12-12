import { useState } from 'react';
import type { Comment, LogEntry, Role, TrackerData } from '../../shared/types';
import { fmtDate, todayStr, uid } from '../util';
import Comments from './Comments';

interface Props {
  data: TrackerData;
  role: Role;
  onLogs: (logs: LogEntry[]) => void;
  onComment: (targetType: 'task' | 'log', targetId: string, text: string) => Promise<void>;
}

export default function LogView({ data, role, onLogs, onComment }: Props) {
  const [date, setDate] = useState(todayStr());
  const [hours, setHours] = useState(1);
  const [text, setText] = useState('');
  const [taskId, setTaskId] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const student = role === 'student';
  const taskTitle = (id?: string) => data.tasks.find((t) => t.id === id)?.title;
  const sorted = [...data.logs].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const forLog = (id: string): Comment[] => data.comments.filter((c) => c.targetType === 'log' && c.targetId === id);

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    const entry: LogEntry = { id: uid(), date, text: text.trim(), hours, ...(taskId ? { taskId } : {}) };
    onLogs([...data.logs, entry]);
    setText('');
  }

  return (
    <div className="stack">
      {student && (
        <form className="card stack" onSubmit={add}>
          <h2>Today's entry</h2>
          <div className="grid2">
            <label>Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></label>
            <label>Hours worked<input type="number" min={0} max={24} step={0.5} value={hours} onChange={(e) => setHours(Number(e.target.value))} /></label>
          </div>
          <label>Related task (optional)
            <select value={taskId} onChange={(e) => setTaskId(e.target.value)}>
              <option value="">None</option>
              {data.tasks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
            </select>
          </label>
          <label>What did you do?
            <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} maxLength={4000} required />
          </label>
          <button className="btn primary">Add entry</button>
        </form>
      )}

      <section className="card">
        <h2>Daily log</h2>
        {sorted.length === 0 && <p className="muted">No entries yet.</p>}
        <ul className="log">
          {sorted.map((l) => {
            const cs = forLog(l.id);
            const unread = cs.filter((c) => c.author === 'supervisor' && !c.readByStudent).length;
            return (
              <li key={l.id}>
                <div className="log-head">
                  <strong>{fmtDate(l.date)}</strong>
                  <span className="chip">{l.hours} h</span>
                  {taskTitle(l.taskId) && <span className="chip">{taskTitle(l.taskId)}</span>}
                  {unread > 0 && <span className="badge new">{unread} new</span>}
                </div>
                <p>{l.text}</p>
                <div className="row">
                  <button className="link" onClick={() => setOpen(open === l.id ? null : l.id)}>
                    {open === l.id ? 'Hide comments' : `Comments (${cs.length})`}
                  </button>
                  {student && (
                    <button className="link danger-text" onClick={() => window.confirm('Delete this entry?') && onLogs(data.logs.filter((x) => x.id !== l.id))}>Delete</button>
                  )}
                </div>
                {open === l.id && <Comments comments={cs} onPost={(t) => onComment('log', l.id, t)} />}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
