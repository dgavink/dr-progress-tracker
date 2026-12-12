import { describe, expect, it } from 'vitest';
import type React from 'react';
import { renderToString } from 'react-dom/server';
import Dashboard from '../src/components/Dashboard';
import Board from '../src/components/Board';
import LogView from '../src/components/LogView';
import More from '../src/components/More';
import Project from '../src/components/Project';
import { SEED_SETTINGS, SEED_TASKS } from '../shared/seed';
import type { TrackerData } from '../shared/types';

const data: TrackerData = {
  tasks: SEED_TASKS.map((t, i) => (i < 3 ? { ...t, status: 'done', doneAt: '2026-12-20T08:00:00.000Z' } : i === 5 ? { ...t, status: 'inprogress' } : t)),
  logs: [{ id: 'l1', date: '2026-12-13', text: 'Set up accounts', hours: 2, taskId: 't01' }],
  comments: [{ id: 'c1', targetType: 'task', targetId: 't01', author: 'supervisor', text: 'Good', createdAt: '2026-12-14T10:00:00.000Z', readByStudent: false }],
  settings: SEED_SETTINGS,
};
const noop = async () => undefined;
const text = (n: React.ReactElement) => renderToString(n).replace(/<!-- -->/g, '').replace(/&#x27;/g, "'");

describe('screens render without errors', () => {
  it('project tab shows the title, supervisor, objectives and live progress', () => {
    const html = text(<Project data={data} />);
    expect(html).toContain('An Edge-Optimized Deep Learning Framework');
    expect(html).toContain('Ms. Maheshika Dayananda');
    expect(html).toContain('LS02-231040');
    for (const o of ['Severity grading', 'Image quality check', 'Edge optimisation', 'Lesion-based explainability', 'Knowledge-driven decision support']) expect(html).toContain(o);
    expect(html).toContain('APTOS 2019');
    expect(html).toContain('0/5 tasks');
  });
  it('dashboard shows the target and objectives', () => {
    const html = text(<Dashboard data={data} />);
    expect(html).toContain('Progress against the plan');
    expect(html).toContain('Obj 4 Explainability');
    expect(html).toContain('60%');
  });
  it('board has the four columns and, for the student, drag handles and status menus', () => {
    const html = text(<Board data={data} role="student" onTasks={() => undefined} onComment={noop} />);
    for (const c of ['To do', 'In progress', 'Hold', 'Done']) expect(html).toContain(c);
    expect(html).toContain('draggable="true"');
    expect(html).toContain('Add task');
    expect(html).toContain('1 new');
  });
  it('board is read-only for the supervisor', () => {
    const html = text(<Board data={data} role="supervisor" onTasks={() => undefined} onComment={noop} />);
    expect(html).not.toContain('draggable="true"');
    expect(html).not.toContain('Add task');
    expect(html).not.toContain('<select aria-label="Status of');
  });
  it('log and settings render per role', () => {
    expect(text(<LogView data={data} role="student" onLogs={() => undefined} onComment={noop} />)).toContain("Today's entry");
    expect(text(<LogView data={data} role="supervisor" onLogs={() => undefined} onComment={noop} />)).not.toContain("Today's entry");
    expect(text(<More data={data} role="supervisor" onSettings={() => undefined} />)).not.toContain('Save settings');
  });
});
