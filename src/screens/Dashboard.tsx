import { EMPLOYEES, LEAD, MODE_LABEL, PLAN_WEEK, SHIFTS, TOURS, emp, fmtTime, shiftTime } from '../data';
import { useDemo, workStatus } from '../store';
import { Avatar, Badge, Icon, PageHead, toast } from '../components/ui';
import CoverAlert from '../components/CoverAlert';
import { useRole } from '../role';
import { canSee, certStatus, certType, fmtIso, statusLabel } from '../certs';

export default function Dashboard() {
  const demo = useDemo();
  const { role } = useRole();
  const today = EMPLOYEES.filter((e) => {
    const c = demo.today[e.id];
    return c && c !== 'abw';
  });
  const present = today.filter((e) => workStatus(demo.punches[e.id]) === 'arbeitet' || workStatus(demo.punches[e.id]) === 'pause');
  const allStops = TOURS.flatMap((t) => t.stops);
  const doneStops = allStops.filter((s) => demo.stops[s.id]?.status === 'erledigt').length;
  const problems = allStops.filter((s) => demo.stops[s.id]?.status === 'problem');
  const openLeave = demo.leaveRequests.map((r, i) => ({ ...r, i })).filter((r) => !demo.leaveDecisions[r.i]);
  const expiring = demo.certs
    .filter((c) => canSee(role.id, c.type) && certStatus(c) !== 'ok')
    .sort((a, b) => (a.until ?? '').localeCompare(b.until ?? ''))
    .map((c) => ({ id: c.emp, type: c.type, label: certType(c.type).label, d: fmtIso(c.until), st: statusLabel(certStatus(c), c.type) }));
  const todos = (demo.published ? 0 : 1) + openLeave.length + problems.length + expiring.length;

  return (
    <div className="page">
      <PageHead
        eyebrow="Betrieb"
        title="Übersicht"
        sub={`Montag, 30.11.2026 · Stand ${fmtTime(demo.now)} Uhr`}
        actions={
          <a className="btn" href="#dienstplan">
            <Icon name="grid" size={15} /> Dienstplan KW {PLAN_WEEK}
          </a>
        }
      />

      {role.planEdit && <CoverAlert />}

      <div className="stats">
        <div className="stat">
          <span>Anwesend</span>
          <b>
            {present.length} <small>von {today.length} geplant</small>
          </b>
        </div>
        <div className="stat">
          <span>Touren heute</span>
          <b>
            {TOURS.length} <small>{doneStops} von {allStops.length} Stopps erledigt</small>
          </b>
        </div>
        <div className="stat">
          <span>Meldungen von Touren</span>
          <b className={problems.length ? 'is-bad' : ''}>
            {problems.length} <small>offen</small>
          </b>
        </div>
        <div className="stat">
          <span>Zu erledigen</span>
          <b className={todos ? 'is-warn' : ''}>
            {todos} <small>Vorgänge</small>
          </b>
        </div>
      </div>

      <div className="grid-2">
        <section className="box">
          <div className="box-head">
            <h2>Anwesenheit heute</h2>
            <a className="link small" href="#zeiten">
              Zur Zeiterfassung
            </a>
          </div>
          <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Mitarbeiter</th>
                <th>Dienst</th>
                <th>Erfassung</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {today.map((e) => {
                const code = demo.today[e.id] as keyof typeof SHIFTS;
                const p = demo.punches[e.id];
                const st = workStatus(p);
                const first = p?.find((x) => x.type === 'kommen');
                const late = !first && demo.now.getHours() * 60 + demo.now.getMinutes() > SHIFTS[code].start * 60 + 5;
                return (
                  <tr key={e.id}>
                    <td>
                      <span className="cell-person">
                        <Avatar name={e.name} size={24} />
                        {e.name}
                      </span>
                    </td>
                    <td>
                      <span className={`shift-chip shift-${code}`}>
                        {SHIFTS[code].label} {shiftTime(SHIFTS[code])}
                      </span>
                    </td>
                    <td className="muted">{MODE_LABEL[e.mode]}</td>
                    <td>
                      {st === 'arbeitet' && <Badge tone="ok">da seit {fmtTime(first!.at)}</Badge>}
                      {st === 'pause' && <Badge tone="info">Pause</Badge>}
                      {st === 'gegangen' && <Badge tone="neutral">gegangen</Badge>}
                      {st === 'aus' && (late ? <Badge tone="warn">noch nicht gestempelt</Badge> : <span className="muted small">erwartet {String(SHIFTS[code].start).padStart(2, '0')}:00</span>)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
          <p className="box-note">Abwesenheiten erscheinen hier nur als „abwesend“, ohne Art. Positionen werden nicht erfasst.</p>
        </section>

        <div className="stack">
          <section className="box">
            <div className="box-head">
              <h2>Zu erledigen</h2>
            </div>
            <ul className="todo">
              {!demo.published && (
                <li>
                  <Icon name="grid" size={16} />
                  <span>
                    <b>Dienstplan KW {PLAN_WEEK} prüfen und veröffentlichen</b>
                    <small>Entwurf · Aushang spätestens Do 03.12.</small>
                  </span>
                  <a className="btn btn-sm" href="#dienstplan">
                    Öffnen
                  </a>
                </li>
              )}
              {openLeave.map((r) => (
                <li key={r.i}>
                  <Icon name="calendar" size={16} />
                  <span>
                    <b>Urlaubsantrag {emp(r.emp).name}</b>
                    <small>
                      {new Date(r.from).toLocaleDateString('de-DE')} bis {new Date(r.to).toLocaleDateString('de-DE')} · 3 Tage · Restanspruch 7 Tage
                    </small>
                  </span>
                  <span className="btn-pair">
                    <button
                      className="btn btn-sm"
                      onClick={() => {
                        demo.decideLeave(r.i, 'abgelehnt');
                        toast('Abgelehnt. Die Person wird informiert.');
                      }}
                    >
                      Ablehnen
                    </button>
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() => {
                        demo.decideLeave(r.i, 'genehmigt');
                        toast('Genehmigt. Die Person wird informiert.');
                      }}
                    >
                      Genehmigen
                    </button>
                  </span>
                </li>
              ))}
              {problems.map((s) => (
                <li key={s.id}>
                  <Icon name="alert" size={16} />
                  <span>
                    <b>Meldung: {s.customer}</b>
                    <small>
                      {demo.stops[s.id].problem} · {fmtTime(demo.stops[s.id].at!)} · über {demo.stops[s.id].via}
                    </small>
                  </span>
                  <button className="btn btn-sm" onClick={() => toast('Wird als Aufgabe für morgen übernommen')}>
                    Für morgen planen
                  </button>
                </li>
              ))}
              {expiring.map((q) => (
                <li key={`${q.id}:${q.type}`}>
                  <Icon name="cert" size={16} />
                  <span>
                    <b>
                      {q.label} {q.st}: {emp(q.id).name}
                    </b>
                    <small>{certType(q.type).isCheck ? 'fällig am' : 'gültig bis'} {q.d} · Erinnerung an Person und Teamleitung</small>
                  </span>
                  <a className="btn btn-sm" href="#nachweise">
                    Ansehen
                  </a>
                </li>
              ))}
            </ul>
            <p className="box-note">Ist {LEAD.first} abwesend, gehen diese Vorgänge an die Vertretung, dann an die Administratoren.</p>
          </section>

          <section className="box">
            <div className="box-head">
              <h2>Touren heute</h2>
              <a className="link small" href="#touren">
                Alle Touren
              </a>
            </div>
            <div className="table-wrap">
          <table className="table">
              <thead>
                <tr>
                  <th>Tour</th>
                  <th>Fahrer</th>
                  <th>Erfassung</th>
                  <th className="num">Stopps</th>
                </tr>
              </thead>
              <tbody>
                {TOURS.map((t) => {
                  const d = t.stops.filter((s) => demo.stops[s.id]?.status === 'erledigt' || demo.stops[s.id]?.status === 'problem').length;
                  return (
                    <tr key={t.id}>
                      <td>
                        <b>{t.name}</b>
                        <small className="block muted">Abfahrt {t.depart}</small>
                      </td>
                      <td>{emp(t.driver).name}</td>
                      <td className="muted">{emp(t.driver).mode === 'papier' ? 'Papier-Tourblatt' : 'App'}</td>
                      <td className="num">
                        <span className="meter">
                          <i style={{ width: `${(d / t.stops.length) * 100}%` }} />
                        </span>
                        {d}/{t.stops.length}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </section>
        </div>
      </div>
    </div>
  );
}
