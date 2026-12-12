import { useState } from 'react';
import type { Role, Settings, TrackerData } from '../../shared/types';
import { STATUS_LABEL } from '../../shared/types';
import { csvCell, download, todayStr } from '../util';

export default function More({ data, role, onSettings }: { data: TrackerData; role: Role; onSettings: (s: Settings) => void }) {
  const [s, setS] = useState<Settings>(data.settings);
  const student = role === 'student';

  function exportCsv() {
    const head = ['Objective', 'Task', 'Status', 'Due', 'Estimated hours', 'Hours spent', 'Notes'];
    const rows = data.tasks.map((t) => [t.objective, t.title, STATUS_LABEL[t.status], t.due, t.estHours, t.spentHours, t.notes]);
    download(`tasks-${todayStr()}.csv`, [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n'), 'text/csv');
  }

  return (
    <div className="stack">
      <section className="card stack">
        <h2>Plan settings</h2>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            onSettings(s);
          }}
        >
          <fieldset disabled={!student}>
            <div className="grid2">
              <label>Project start<input type="date" value={s.projectStart} onChange={(e) => setS({ ...s, projectStart: e.target.value })} required /></label>
              <label>Interim presentation<input type="date" value={s.interimDate} onChange={(e) => setS({ ...s, interimDate: e.target.value })} required /></label>
              <label>Target % by interim<input type="number" min={0} max={100} value={s.targetPercent} onChange={(e) => setS({ ...s, targetPercent: Number(e.target.value) })} required /></label>
            </div>
          </fieldset>
          {student && <button className="btn primary">Save settings</button>}
        </form>
      </section>

      <section className="card stack">
        <h2>Export</h2>
        <div className="row wrap">
          <button className="btn" onClick={() => download(`tracker-${todayStr()}.json`, JSON.stringify(data, null, 2), 'application/json')}>Download everything (JSON)</button>
          <button className="btn" onClick={exportCsv}>Download tasks (CSV)</button>
        </div>
        <p className="muted small">Keep an occasional JSON download as a backup of the board, daily log and comments.</p>
      </section>
    </div>
  );
}
