import { PROJECT } from '../../shared/project';
import { overallPercent, percentByObjective } from '../../shared/progress';
import type { TrackerData } from '../../shared/types';
import { fmtDate, objectiveColor } from '../util';
import RetinaLive from './RetinaLive';

const DETAIL_KEYS = new Set(['Student', 'Registration number', 'Supervisor']);

export default function Project({ data }: { data: TrackerData }) {
  const progress = new Map(percentByObjective(data.tasks).map((o) => [o.objective, o]));
  const people = PROJECT.details.filter(([k]) => DETAIL_KEYS.has(k));
  const rest = PROJECT.details.filter(([k]) => !DETAIL_KEYS.has(k));
  const overall = overallPercent(data.tasks);

  return (
    <div className="proj">
      <section className="proj-hero">
        <RetinaLive className="proj-art" />
        <p className="proj-kicker">Final-year research project</p>
        <h2 className="proj-title">{PROJECT.title}</h2>
        <ul className="proj-people">
          {people.map(([k, v]) => (
            <li key={k}><span>{k}</span><strong>{v}</strong></li>
          ))}
          <li><span>Overall progress</span><strong>{overall.toFixed(0)}% done</strong></li>
        </ul>
        <dl className="proj-meta">
          {rest.map(([k, v]) => (
            <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
      </section>

      <section className="proj-aim">
        <h2>Aim</h2>
        <p>{PROJECT.aim}</p>
      </section>

      <section>
        <h2 className="proj-h">Objectives</h2>
        <div className="obj-grid">
          {PROJECT.objectives.map((o, i) => {
            const p = progress.get(o.tag);
            const pct = p?.percent ?? 0;
            const main = o.tag === 'Obj 4 Explainability';
            return (
              <article key={o.tag} className={`obj-card${main ? ' main' : ''}`} style={{ '--c': objectiveColor(o.tag) } as React.CSSProperties}>
                <header>
                  <span className="obj-n">{i + 1}</span>
                  {main ? <span className="chip emph">Main emphasis</span> : null}
                </header>
                <h3>{o.title}</h3>
                <p>{o.text}</p>
                <div className="obj-foot">
                  <span className="bar-track" role="img" aria-label={`${o.title}: ${pct.toFixed(0)}% done`}>
                    <span className="bar-fill" style={{ width: `${pct}%`, background: 'var(--c)' }} />
                  </span>
                  <span className="bar-num">{p ? `${p.done}/${p.total} tasks · ${pct.toFixed(0)}%` : 'No tasks yet'}</span>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="proj-h">Datasets</h2>
        <div className="ds-grid">
          {PROJECT.data.map(([k, v]) => (
            <article key={k} className="ds-card">
              <h3>{k}</h3>
              <p>{v}</p>
            </article>
          ))}
        </div>
      </section>

      <div className="proj-cols">
        <section className="card">
          <h2>How it will be evaluated</h2>
          <ul className="checks">
            {PROJECT.evaluation.map((e) => (
              <li key={e}>
                <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                <span>{e}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <h2>Milestones</h2>
          <ol className="timeline">
            <li><strong>Plan start</strong><span>{fmtDate(data.settings.projectStart)}</span></li>
            <li><strong>Interim date in the tracker</strong><span>{fmtDate(data.settings.interimDate)}, target {data.settings.targetPercent}%</span></li>
            {PROJECT.milestones.map(([k, v]) => (
              <li key={k}><strong>{k}</strong><span>{v}</span></li>
            ))}
          </ol>
        </section>
      </div>

      <section className="proj-ethics">
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6zM9 12l2.2 2.2L15.5 10" /></svg>
        <div>
          <h2>Ethics</h2>
          <p>{PROJECT.ethics}</p>
        </div>
      </section>

      <p className="chips">{PROJECT.stack.map((s) => <span className="chip" key={s}>{s}</span>)}</p>
    </div>
  );
}
