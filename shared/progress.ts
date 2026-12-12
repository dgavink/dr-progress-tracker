import { OBJECTIVES } from './types.js';
import type { LogEntry, Objective, Settings, Task } from './types.js';

const DAY = 86_400_000;

export const toMs = (d: string): number => Date.parse(d.slice(0, 10) + 'T00:00:00Z');
export const toDateStr = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
const weight = (t: Task): number => (t.estHours > 0 ? t.estHours : 1);

export function overallPercent(tasks: Task[]): number {
  const total = tasks.reduce((s, t) => s + weight(t), 0);
  if (!total) return 0;
  const done = tasks.filter((t) => t.status === 'done').reduce((s, t) => s + weight(t), 0);
  return (done / total) * 100;
}

export interface ObjectiveProgress {
  objective: Objective;
  percent: number;
  done: number;
  total: number;
}

export function percentByObjective(tasks: Task[]): ObjectiveProgress[] {
  return OBJECTIVES.map((objective) => {
    const list = tasks.filter((t) => t.objective === objective);
    return {
      objective,
      percent: overallPercent(list),
      done: list.filter((t) => t.status === 'done').length,
      total: list.length,
    };
  }).filter((o) => o.total > 0);
}

/** Straight line from 0% at project start to the target % on the interim date. */
export function targetPercentAt(dateMs: number, s: Settings): number {
  const start = toMs(s.projectStart);
  const end = toMs(s.interimDate);
  if (end <= start) return s.targetPercent;
  const frac = Math.min(1, Math.max(0, (dateMs - start) / (end - start)));
  return frac * s.targetPercent;
}

/** Share of total estimated work that was done by the end of the given day. */
export function actualPercentAt(tasks: Task[], dateMs: number): number {
  const total = tasks.reduce((s, t) => s + weight(t), 0);
  if (!total) return 0;
  const done = tasks
    .filter((t) => t.status === 'done')
    .filter((t) => Date.parse(t.doneAt ?? t.updatedAt) <= dateMs + DAY - 1)
    .reduce((s, t) => s + weight(t), 0);
  return (done / total) * 100;
}

export function mondayOf(dateStr: string): string {
  const ms = toMs(dateStr);
  const dow = new Date(ms).getUTCDay(); // 0 = Sunday
  return toDateStr(ms - ((dow + 6) % 7) * DAY);
}

export function weeklyHours(logs: LogEntry[]): { week: string; hours: number }[] {
  const map = new Map<string, number>();
  for (const l of logs) map.set(mondayOf(l.date), (map.get(mondayOf(l.date)) ?? 0) + l.hours);
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([week, hours]) => ({ week, hours }));
}

export function counts(tasks: Task[], today: string) {
  return {
    overdue: tasks.filter((t) => t.status !== 'done' && t.due && t.due < today).length,
    onHold: tasks.filter((t) => t.status === 'hold').length,
    inProgress: tasks.filter((t) => t.status === 'inprogress').length,
    done: tasks.filter((t) => t.status === 'done').length,
    total: tasks.length,
  };
}
