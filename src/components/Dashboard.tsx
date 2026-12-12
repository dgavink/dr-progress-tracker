import { actualPercentAt, counts, percentByObjective, targetPercentAt, toDateStr, toMs, weeklyHours } from '../../shared/progress';
import type { TrackerData } from '../../shared/types';
import { fmtDate, todayStr } from '../util';

const DAY = 86_400_000;

function Tile({ label, value, tone }: { label: string; value: string; tone?: 'warn' | 'good' }) {
  return (
    <div className={`tile ${tone ?? ''}`}>
      <div className="tile-value">{value}</div>
      <div className="tile-label">{label}</div>
    </div>
  );
}

function ProgressChart({ data }: { data: TrackerData }) {
  const { tasks, settings } = data;
  const start = toMs(settings.projectStart);
  const interim = toMs(settings.interimDate);
  const end = interim + 7 * DAY;
  const today = toMs(todayStr());
  const W = 640, H = 260, L = 40, R = 16, T = 16, B = 32;
  const x = (ms: number) => L + ((ms - start) / Math.max(1, end - start)) * (W - L - R);
  const y = (p: number) => T + (1 - p / 100) * (H - T - B);

  const lastActual = Math.min(today, end);
  const days: number[] = [];
  for (let d = start; d <= lastActual; d += DAY) days.push(d);
  if (!days.length) days.push(start);
  const actual = days.map((d) => `${x(d).toFixed(1)},${y(actualPercentAt(tasks, d)).toFixed(1)}`).join(' ');
  const target = [start, interim, end].map((d) => `${x(d).toFixed(1)},${y(targetPercentAt(d, settings)).toFixed(1)}`).join(' ');
  const nowPct = actualPercentAt(tasks, lastActual);
  const wantedNow = targetPercentAt(Math.min(today, interim), settings);

  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Progress ${nowPct.toFixed(0)}% against a target of ${settings.targetPercent}% by ${fmtDate(settings.interimDate)}`}>
        {[0, 25, 50, 75, 100].map((p) => (
          <g key={p}>
            <line x1={L} x2={W - R} y1={y(p)} y2={y(p)} className="grid" />
            <text x={L - 6} y={y(p) + 4} textAnchor="end" className="axis">{p}%</text>
          </g>
        ))}
        <line x1={x(interim)} x2={x(interim)} y1={T} y2={H - B} className="interim" />
        <text x={x(interim) - 4} y={T + 10} textAnchor="end" className="axis">Interim</text>
        {today >= start && today <= end && <line x1={x(today)} x2={x(today)} y1={T} y2={H - B} className="today" />}
        <polyline points={target} className="line-target" fill="none" />
        <polyline points={actual} className="line-actual" fill="none" />
        <text x={L} y={H - 10} className="axis">{fmtDate(settings.projectStart)}</text>
        <text x={W - R} y={H - 10} textAnchor="end" className="axis">{fmtDate(toDateStr(end))}</text>
      </svg>
      <figcaption>
        <span className="key actual" /> Actual ({nowPct.toFixed(0)}% done)
        <span className="key target" /> Plan ({wantedNow.toFixed(0)}% expected today, {settings.targetPercent}% by interim)
      </figcaption>
    </figure>
  );
}

export default function Dashboard({ data }: { data: TrackerData }) {
  const { tasks, logs, settings } = data;
  const today = todayStr();
  const c = counts(tasks, today);
  const byCount = c.total ? (c.done / c.total) * 100 : 0;
  const overall = actualPercentAt(tasks, toMs(today));
  const expected = targetPercentAt(Math.min(toMs(today), toMs(settings.interimDate)), settings);
  const daysLeft = Math.ceil((toMs(settings.interimDate) - toMs(today)) / DAY);
  const hours = weeklyHours(logs);
  const maxH = Math.max(1, ...hours.map((h) => h.hours));
  const loggedTotal = logs.reduce((s, l) => s + l.hours, 0);
  const behind = overall + 0.5 < expected;

  return (
    <div className="stack">
      <div className="tiles">
        <Tile label="Overall progress (by planned hours)" value={`${overall.toFixed(0)}%`} tone={behind ? 'warn' : 'good'} />
        <Tile label={`Target by ${fmtDate(settings.interimDate)}`} value={`${settings.targetPercent}%`} />
        <Tile label={daysLeft >= 0 ? 'Days to interim presentation' : 'Days since interim'} value={String(Math.abs(daysLeft))} />
        <Tile label="Tasks done" value={`${c.done} / ${c.total}`} />
        <Tile label="Overdue" value={String(c.overdue)} tone={c.overdue ? 'warn' : undefined} />
        <Tile label="On hold" value={String(c.onHold)} />
        <Tile label="Hours logged" value={loggedTotal.toFixed(1)} />
        <Tile label="Tasks by count" value={`${byCount.toFixed(0)}%`} />
      </div>

      <section className="card">
        <h2>Progress against the plan</h2>
        <ProgressChart data={data} />
      </section>

      <section className="card">
        <h2>Progress by objective</h2>
        <ul className="bars">
          {percentByObjective(tasks).map((o) => (
            <li key={o.objective}>
              <span className="bar-label">{o.objective}</span>
              <span className="bar-track" role="img" aria-label={`${o.objective}: ${o.percent.toFixed(0)}% done`}>
                <span className="bar-fill" style={{ width: `${o.percent}%` }} />
              </span>
              <span className="bar-num">{o.done}/{o.total} · {o.percent.toFixed(0)}%</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>Hours logged per week</h2>
        {hours.length === 0 ? (
          <p className="muted">No hours logged yet.</p>
        ) : (
          <ul className="bars">
            {hours.map((h) => (
              <li key={h.week}>
                <span className="bar-label">Week of {fmtDate(h.week)}</span>
                <span className="bar-track"><span className="bar-fill alt" style={{ width: `${(h.hours / maxH) * 100}%` }} /></span>
                <span className="bar-num">{h.hours.toFixed(1)} h</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
