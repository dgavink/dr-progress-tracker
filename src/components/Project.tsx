import { PROJECT } from '../../shared/project';
import { percentByObjective } from '../../shared/progress';
import type { TrackerData } from '../../shared/types';
import { objectiveColor } from '../util';

export default function Project({ data }: { data: TrackerData }) {
  const progress = new Map(percentByObjective(data.tasks).map((o) => [o.objective, o]));

  return (
    <div className="stack">
      <section className="card">
        <p className="muted small">Final-year research project</p>
        <h2 className="project-title">{PROJECT.title}</h2>
        <dl className="facts">
          {PROJECT.details.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="card">
        <h2>Aim</h2>
        <p>{PROJECT.aim}</p>
      </section>

      <section className="card">
        <h2>Objectives and progress</h2>
        <ol className="objectives">
          {PROJECT.objectives.map((o) => {
            const p = progress.get(o.tag);
            return (
              <li key={o.tag}>
                <strong>{o.title}</strong>
                <p>{o.text}</p>
                <div className="bar-line">
                  <span className="bar-track" role="img" aria-label={`${o.title}: ${(p?.percent ?? 0).toFixed(0)}% done`}>
                    <span className="bar-fill" style={{ width: `${p?.percent ?? 0}%`, background: objectiveColor(o.tag) }} />
                  </span>
                  <span className="bar-num">{p ? `${p.done}/${p.total} tasks · ${p.percent.toFixed(0)}%` : 'No tasks yet'}</span>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="card">
        <h2>Datasets</h2>
        <dl className="facts wide">
          {PROJECT.data.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="card">
        <h2>How it will be evaluated</h2>
        <ul className="plain">
          {PROJECT.evaluation.map((e) => <li key={e}>{e}</li>)}
        </ul>
      </section>

      <section className="card">
        <h2>Ethics</h2>
        <p>{PROJECT.ethics}</p>
      </section>

      <section className="card">
        <h2>Milestones</h2>
        <dl className="facts wide">
          <div>
            <dt>Plan start</dt>
            <dd>{data.settings.projectStart}</dd>
          </div>
          <div>
            <dt>Interim date set in the tracker</dt>
            <dd>{data.settings.interimDate} (target {data.settings.targetPercent}%)</dd>
          </div>
          {PROJECT.milestones.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="card">
        <h2>Tools</h2>
        <p className="chips">{PROJECT.stack.map((s) => <span className="chip" key={s}>{s}</span>)}</p>
      </section>
    </div>
  );
}
