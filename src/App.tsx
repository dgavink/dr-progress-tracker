import { useCallback, useEffect, useRef, useState } from 'react';
import type { LogEntry, Settings, Task, TrackerData } from '../shared/types';
import { api } from './api';
import type { Loaded, Me } from './api';
import Board from './components/Board';
import Dashboard from './components/Dashboard';
import LogView from './components/LogView';
import Login from './components/Login';
import FundusArt from './components/FundusArt';
import More from './components/More';
import Project from './components/Project';

type Tab = 'dashboard' | 'project' | 'board' | 'log' | 'more';
type SaveState = 'saved' | 'saving' | 'error';
type Patch = { tasks?: Task[]; logs?: LogEntry[]; settings?: Settings };

const TABS: [Tab, string][] = [['dashboard', 'Dashboard'], ['project', 'Project'], ['board', 'Board'], ['log', 'Daily log'], ['more', 'Settings & export']];

export default function App() {
  const [me, setMe] = useState<Me | null | undefined>(undefined); // undefined = checking
  const [data, setData] = useState<TrackerData | null>(null);
  const [tab, setTab] = useState<Tab>('dashboard');
  const [save, setSave] = useState<SaveState>('saved');
  const [error, setError] = useState('');
  const dirty = useRef<Patch>({});
  const timer = useRef<number | undefined>(undefined);
  const saving = useRef(false);

  const loadAll = useCallback(async () => {
    const d: Loaded = await api.load();
    setData({ tasks: d.tasks, logs: d.logs, comments: d.comments, settings: d.settings });
  }, []);

  const signedOut = useCallback(() => {
    setMe(null);
    setData(null);
  }, []);

  // Check for an existing session when the page opens.
  useEffect(() => {
    api.me().then(setMe).catch(() => setMe(null));
  }, []);

  useEffect(() => {
    if (!me) return;
    loadAll().catch((e: Error & { status?: number }) => (e.status === 401 ? signedOut() : setError(e.message)));
  }, [me, loadAll, signedOut]);

  // Refresh every minute so each person sees the other's changes (never while the student has unsaved edits).
  useEffect(() => {
    if (!me) return;
    const id = window.setInterval(() => {
      if (document.hidden || Object.keys(dirty.current).length || saving.current) return;
      loadAll().catch(() => undefined);
    }, 60_000);
    return () => window.clearInterval(id);
  }, [me, loadAll]);

  const flush = useCallback(async () => {
    if (saving.current || !Object.keys(dirty.current).length) return;
    const patch = dirty.current;
    dirty.current = {};
    saving.current = true;
    setSave('saving');
    try {
      await api.save(patch);
      setSave(Object.keys(dirty.current).length ? 'saving' : 'saved');
    } catch (e) {
      dirty.current = { ...patch, ...dirty.current }; // keep unsaved changes so they can be retried
      if ((e as Error & { status?: number }).status === 401) return signedOut();
      setSave('error');
      setError((e as Error).message);
    } finally {
      saving.current = false;
      if (Object.keys(dirty.current).length) window.setTimeout(() => void flush(), 1500);
    }
  }, [signedOut]);

  const change = useCallback((patch: Patch) => {
    setData((d) => (d ? { ...d, ...patch } : d));
    dirty.current = { ...dirty.current, ...patch };
    setSave('saving');
    setError('');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush(), 500);
  }, [flush]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (Object.keys(dirty.current).length) e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  const addComment = useCallback(async (targetType: 'task' | 'log', targetId: string, text: string) => {
    const r = await api.addComment(targetType, targetId, text);
    setData((d) => (d ? { ...d, comments: r.comments } : d));
  }, []);

  if (me === undefined) return <main className="login-wrap"><p className="muted">Loading…</p></main>;
  if (me === null) return <Login onLogin={setMe} />;

  const student = me.role === 'student';
  const unread = data ? data.comments.filter((c) => c.author === 'supervisor' && !c.readByStudent).length : 0;
  const title = TABS.find(([id]) => id === tab)?.[1] ?? '';

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">
          <FundusArt className="brand-mark" />
          <div>
            <strong>DR research</strong>
            <span>{student ? 'Student' : 'Supervisor'}</span>
          </div>
        </div>
        <nav className="nav" aria-label="Sections">
          {TABS.map(([id, label]) => (
            <button key={id} className={tab === id ? 'active' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
              <Icon name={id} />
              <span>{label}</span>
              {id === 'board' && student && unread > 0 ? <span className="badge new">{unread}</span> : null}
            </button>
          ))}
        </nav>
      </aside>

      <div className="content">
        <header className="page-head">
          <div>
            <h1>{title}</h1>
            <p className="muted small">{student ? 'You can edit everything here.' : 'Read-only view. You can add comments.'}</p>
          </div>
          <div className="row">
            {student && <span className={`save ${save}`} role="status">{save === 'saved' ? 'All changes saved' : save === 'saving' ? 'Saving…' : 'Not saved. Retrying…'}</span>}
            <button className="btn" onClick={() => void api.logout().finally(signedOut)}>Sign out</button>
          </div>
        </header>

        {student && unread > 0 && (
          <div className="banner">
            You have {unread} new comment{unread > 1 ? 's' : ''} from your supervisor.
            <button className="btn" onClick={() => void api.markRead().then((r) => setData((d) => (d ? { ...d, comments: r.comments } : d)))}>Mark all as read</button>
          </div>
        )}
        {error && <div className="banner error" role="alert">{error}</div>}

        <main>
          {!data ? (
            <p className="muted">Loading your data…</p>
          ) : tab === 'dashboard' ? (
            <Dashboard data={data} />
          ) : tab === 'project' ? (
            <Project data={data} />
          ) : tab === 'board' ? (
            <Board data={data} role={me.role} onTasks={(tasks) => change({ tasks })} onComment={addComment} />
          ) : tab === 'log' ? (
            <LogView data={data} role={me.role} onLogs={(logs) => change({ logs })} onComment={addComment} />
          ) : (
            <More data={data} role={me.role} onSettings={(settings) => change({ settings })} />
          )}
        </main>
      </div>
    </div>
  );
}

const ICONS: Record<Tab, string> = {
  dashboard: 'M4 13h6V4H4v9zm0 7h6v-5H4v5zm9 0h7v-9h-7v9zm0-16v5h7V4h-7z',
  project: 'M7 3h7l5 5v13H7V3zm7 1.5V9h4.5L14 4.5zM9 13h8v1.5H9V13zm0 3h8v1.5H9V16z',
  board: 'M4 4h5v16H4V4zm6.5 0h5v10h-5V4zM17 4h3v6h-3V4z',
  log: 'M5 3h12a2 2 0 012 2v16H7a2 2 0 01-2-2V3zm3 4v1.5h8V7H8zm0 4v1.5h8V11H8zm0 4v1.5h5V15H8z',
  more: 'M4 7h9v2H4V7zm11 0h5v2h-5V7zM4 15h5v2H4v-2zm7 0h9v2h-9v-2zM13 5h2v6h-2V5zM9 13h2v6H9v-6z',
};

function Icon({ name }: { name: Tab }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={ICONS[name]} fill="currentColor" />
    </svg>
  );
}
