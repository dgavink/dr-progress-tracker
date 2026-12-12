import { useCallback, useEffect, useRef, useState } from 'react';
import type { LogEntry, Settings, Task, TrackerData } from '../shared/types';
import { api } from './api';
import type { Loaded, Me } from './api';
import Board from './components/Board';
import Dashboard from './components/Dashboard';
import LogView from './components/LogView';
import Login from './components/Login';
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

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <h1>DR research progress</h1>
          <span className="muted small">{student ? 'Student view (you can edit)' : 'Supervisor view (read only, comments allowed)'}</span>
        </div>
        <div className="row">
          {student && <span className={`save ${save}`} role="status">{save === 'saved' ? 'All changes saved' : save === 'saving' ? 'Saving…' : 'Not saved. Retrying…'}</span>}
          <button className="btn" onClick={() => void api.logout().finally(signedOut)}>Sign out</button>
        </div>
      </header>

      <nav className="tabs" aria-label="Sections">
        {TABS.map(([id, label]) => (
          <button key={id} className={tab === id ? 'active' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            {label}{id === 'board' && student && unread > 0 ? <span className="badge new">{unread}</span> : null}
          </button>
        ))}
      </nav>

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
  );
}
