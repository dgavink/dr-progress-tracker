import { describe, expect, it } from 'vitest';
import {
  actualPercentAt, counts, mondayOf, overallPercent, percentByObjective, targetPercentAt, toMs, weeklyHours,
} from '../shared/progress.js';
import { SEED_SETTINGS, SEED_TASKS } from '../shared/seed.js';
import type { Task } from '../shared/types.js';

const mk = (over: Partial<Task>): Task => ({ ...SEED_TASKS[0]!, ...over });

describe('progress maths', () => {
  it('is 0% when nothing is done and weights by estimated hours', () => {
    expect(overallPercent(SEED_TASKS)).toBe(0);
    const tasks = [mk({ id: 'a', estHours: 3, status: 'done' }), mk({ id: 'b', estHours: 1, status: 'todo' })];
    expect(overallPercent(tasks)).toBeCloseTo(75);
  });

  it('seed data totals about 150 hours and covers all objectives', () => {
    const total = SEED_TASKS.reduce((s, t) => s + t.estHours, 0);
    expect(total).toBeGreaterThan(140);
    expect(total).toBeLessThan(170);
    expect(percentByObjective(SEED_TASKS).length).toBe(9);
  });

  it('target line goes from 0 to 60% by the interim date and then stays', () => {
    expect(targetPercentAt(toMs('2026-12-12'), SEED_SETTINGS)).toBe(0);
    expect(targetPercentAt(toMs('2027-03-09'), SEED_SETTINGS)).toBeCloseTo(60);
    expect(targetPercentAt(toMs('2027-05-01'), SEED_SETTINGS)).toBeCloseTo(60);
    const mid = targetPercentAt(toMs('2027-01-24'), SEED_SETTINGS);
    expect(mid).toBeGreaterThan(25);
    expect(mid).toBeLessThan(35);
  });

  it('actual percent counts a task only from its done date', () => {
    const tasks = [mk({ status: 'done', estHours: 1, doneAt: '2027-01-10T10:00:00.000Z' }), mk({ id: 'x', estHours: 1 })];
    expect(actualPercentAt(tasks, toMs('2027-01-09'))).toBe(0);
    expect(actualPercentAt(tasks, toMs('2027-01-10'))).toBe(50);
  });

  it('groups hours by week starting Monday', () => {
    expect(mondayOf('2026-12-13')).toBe('2026-12-07'); // Sunday
    expect(mondayOf('2026-12-14')).toBe('2026-12-14'); // Monday
    const w = weeklyHours([
      { id: '1', date: '2026-12-14', text: 'a', hours: 2 },
      { id: '2', date: '2026-12-18', text: 'b', hours: 3 },
      { id: '3', date: '2026-12-21', text: 'c', hours: 1 },
    ]);
    expect(w).toEqual([{ week: '2026-12-14', hours: 5 }, { week: '2026-12-21', hours: 1 }]);
  });

  it('counts overdue and on-hold tasks', () => {
    const tasks = [
      mk({ id: '1', due: '2026-12-01', status: 'todo' }),
      mk({ id: '2', due: '2026-12-01', status: 'done' }),
      mk({ id: '3', due: '2027-01-01', status: 'hold' }),
    ];
    const c = counts(tasks, '2026-12-12');
    expect(c.overdue).toBe(1);
    expect(c.onHold).toBe(1);
    expect(c.done).toBe(1);
  });
});
