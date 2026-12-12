import { useState } from 'react';
import { STATUSES, STATUS_LABEL } from '../../shared/types';
import type { Comment, Role, Status, Task, TrackerData } from '../../shared/types';
import { fmtDate, objectiveColor, todayStr, uid } from '../util';
import TaskEditor, { withStatus } from './TaskEditor';

interface Props {
  data: TrackerData;
  role: Role;
  onTasks: (tasks: Task[]) => void;
  onComment: (targetType: 'task' | 'log', targetId: string, text: string) => Promise<void>;
}

function blankTask(): Task {
  return {
    id: uid(), title: '', objective: 'Setup', status: 'todo', due: '', estHours: 2, spentHours: 0, notes: '',
    updatedAt: new Date().toISOString(),
  };
}

export default function Board({ data, role, onTasks, onComment }: Props) {
  const [editing, setEditing] = useState<{ task: Task; isNew: boolean } | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [filter, setFilter] = useState('All');
  const [col, setCol] = useState<Status>('todo'); // the column shown on phones
  const student = role === 'student';
  const today = todayStr();

  const forTask = (id: string): Comment[] => data.comments.filter((c) => c.targetType === 'task' && c.targetId === id);
  const objectives = ['All', ...Array.from(new Set(data.tasks.map((t) => t.objective)))];
  const visible = data.tasks.filter((t) => filter === 'All' || t.objective === filter);

  function move(id: string, status: Status) {
    onTasks(data.tasks.map((t) => (t.id === id && t.status !== status ? withStatus(t, status) : t)));
  }

  return (
    <div className="stack">
      <div className="row wrap">
        <label className="inline">Objective
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            {objectives.map((o) => <option key={o}>{o}</option>)}
          </select>
        </label>
        {student && <button className="btn primary push" onClick={() => setEditing({ task: blankTask(), isNew: true })}>+ Add task</button>}
      </div>

      <div className="col-tabs" role="tablist" aria-label="Status">
        {STATUSES.map((s) => (
          <button key={s} role="tab" aria-selected={col === s} className={col === s ? 'active' : ''} onClick={() => setCol(s)}>
            <i className={`status-dot ${s}`} />{STATUS_LABEL[s]} <span className="count">{visible.filter((t) => t.status === s).length}</span>
          </button>
        ))}
      </div>

      <div className="board">
        {STATUSES.map((s) => {
          const list = visible.filter((t) => t.status === s);
          const hours = list.reduce((a, t) => a + t.estHours, 0);
          return (
            <section
              key={s}
              className={`column ${s} ${dragId ? 'droppable' : ''} ${col === s ? 'col-current' : ''}`}
              aria-label={STATUS_LABEL[s]}
              onDragOver={(e) => student && e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (student && dragId) move(dragId, s);
                setDragId(null);
              }}
            >
              <h2><i className={`status-dot ${s}`} />{STATUS_LABEL[s]} <span className="count">{list.length}</span><span className="muted small col-hours">{hours} h</span></h2>
              {list.map((t) => {
                const cs = forTask(t.id);
                const unread = cs.filter((c) => c.author === 'supervisor' && !c.readByStudent).length;
                const overdue = t.status !== 'done' && t.due && t.due < today;
                return (
                  <article
                    key={t.id}
                    className={`task ${dragId === t.id ? 'dragging' : ''}`}
                    style={{ borderLeftColor: objectiveColor(t.objective) }}
                    draggable={student}
                    onDragStart={() => setDragId(t.id)}
                    onDragEnd={() => setDragId(null)}
                  >
                    <button className="task-title" onClick={() => setEditing({ task: t, isNew: false })}>{t.title}</button>
                    <div className="chips">
                      <span className="chip">{t.objective}</span>
                      <span className={`chip ${overdue ? 'late' : ''}`}>{overdue ? 'Overdue · ' : ''}{fmtDate(t.due)}</span>
                      <span className="chip">{t.spentHours}/{t.estHours} h</span>
                      {cs.length > 0 && <span className="chip">{cs.length} comment{cs.length > 1 ? 's' : ''}</span>}
                      {unread > 0 && <span className="badge new">{unread} new</span>}
                    </div>
                    {student && (
                      <select aria-label={`Status of ${t.title}`} value={t.status} onChange={(e) => move(t.id, e.target.value as Status)}>
                        {STATUSES.map((x) => <option key={x} value={x}>{STATUS_LABEL[x]}</option>)}
                      </select>
                    )}
                  </article>
                );
              })}
              {list.length === 0 && <p className="muted small">Nothing here.</p>}
            </section>
          );
        })}
      </div>

      {editing && (
        <TaskEditor
          key={editing.task.id}
          task={editing.task}
          isNew={editing.isNew}
          role={role}
          comments={forTask(editing.task.id)}
          onClose={() => setEditing(null)}
          onComment={(text) => onComment('task', editing.task.id, text)}
          onDelete={(id) => {
            onTasks(data.tasks.filter((t) => t.id !== id));
            setEditing(null);
          }}
          onSave={(t) => {
            onTasks(editing.isNew ? [...data.tasks, t] : data.tasks.map((x) => (x.id === t.id ? t : x)));
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}
