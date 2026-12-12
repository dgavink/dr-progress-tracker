export const todayStr = (): string => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; // local date
};

export const uid = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);

export function fmtDate(d: string): string {
  if (!d) return 'No date';
  const [y, m, day] = d.split('-').map(Number);
  return new Date(y!, m! - 1, day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function download(filename: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const csvCell = (v: string | number): string => `"${String(v).replace(/"/g, '""')}"`;

import { OBJECTIVES } from '../shared/types';

/** One stable colour per objective, used for card stripes, chips and progress bars. */
export function objectiveColor(objective: string): string {
  const i = Math.max(0, OBJECTIVES.indexOf(objective as (typeof OBJECTIVES)[number]));
  const hue = (i * 47 + 195) % 360;
  return `hsl(${hue} 58% 48%)`;
}
