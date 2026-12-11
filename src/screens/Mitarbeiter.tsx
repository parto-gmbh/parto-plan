import { useState } from 'react';
import { Area, DAY_SHORT, EMPLOYEES, MODE_LABEL, QUAL_LABEL, ROLE, RULE_LABEL, RuleKind, SHIFTS, ShiftCode, badgeNo, emp } from '../data';
import { availText } from '../roster';
import { useDemo } from '../store';
import { Avatar, Badge, Icon, PageHead, toast } from '../components/ui';
import { useRole } from '../role';
import { canSee, certStatus, certType, expectedTypes, findCert, fmtIso, hasQual, statusLabel, statusTone } from '../certs';
import { TODAY } from '../data';

type Filter = 'alle' | Area;

export default function Mitarbeiter() {
  const { role } = useRole();
  const demo = useDemo();
  const certsVisible = role.planEdit || role.privateData;
  const worst = (id: string) => {
    const st = expectedTypes(emp(id)).map((t) => certStatus(findCert(demo.certs, id, t)));
    return st.some((x) => x === 'abgelaufen' || x === 'fehlt') ? 'abgelaufen' : st.includes('bald') ? 'bald' : 'ok';
  };
  const [filter, setFilter] = useState<Filter>('alle');
  const [sel, setSel] = useState('josef');
  const list = EMPLOYEES.filter((e) => filter === 'alle' || e.area === filter);
  const e = emp(sel);

  return (
    <div className="page">
      <PageHead
        eyebrow="Stammdaten"
        title="Mitarbeiter"
        sub={`${EMPLOYEES.length} aktive Mitarbeiter · dienstliche Angaben`}
        actions={
          <>
            <button className="btn" onClick={() => toast('Import aus DATEV oder Excel (Demo)')}>
              <Icon name="download" size={15} /> Importieren
            </button>
            <button className="btn btn-primary" onClick={() => toast('Einladung per E-Mail-Code oder Ausweiskarte (Demo)')}>
              Mitarbeiter anlegen
            </button>
          </>
        }
      />

      <div className="split">
        <section className="box flush">
          <div className="box-toolbar">
            <div className="seg">
              {(
                [
                  ['alle', 'Alle'],
                  ['lager', 'Lager'],
                  ['touren', 'Touren'],
                ] as [Filter, string][]
              ).map(([id, l]) => (
                <button key={id} className={filter === id ? 'active' : ''} onClick={() => setFilter(id)}>
                  {l}
                </button>
              ))}
            </div>
            <span className="muted small">{list.length} Einträge</span>
          </div>
          <div className="table-wrap">
            <table className="table table-click">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Tätigkeit</th>
                  <th>Arbeitsweise</th>
                  <th>Qualifikationen</th>
                  <th className="num">Soll / Woche</th>
                  <th>Ausweis</th>
                </tr>
              </thead>
              <tbody>
                {list.map((x) => (
                  <tr key={x.id} className={sel === x.id ? 'selected' : ''} onClick={() => setSel(x.id)}>
                    <td>
                      <span className="cell-person">
                        <Avatar name={x.name} size={24} />
                        <b>{x.name}</b>
                      </span>
                    </td>
                    <td>{x.job}</td>
                    <td className="muted">{MODE_LABEL[x.mode]}</td>
                    <td>
                      {x.quals.map((q) => (
                        <Badge key={q} tone={!certsVisible || hasQual(demo.certs, x, q, TODAY) ? 'neutral' : 'bad'}>
                          {QUAL_LABEL[q]}
                        </Badge>
                      ))}
                      {certsVisible && worst(x.id) === 'abgelaufen' && <Badge tone="bad">Nachweis fällig</Badge>}
                      {certsVisible && worst(x.id) === 'bald' && <Badge tone="warn">Nachweis bald fällig</Badge>}
                      {!x.quals.length && (!certsVisible || worst(x.id) === 'ok') && <span className="muted">–</span>}
                    </td>
                    <td className="num">{x.weeklyHours.toLocaleString('de-DE')} Std.</td>
                    <td className="mono muted">{badgeNo(x.id)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="box detail">
          <div className="detail-head">
            <Avatar name={e.name} size={44} />
            <div>
              <h2>{e.name}</h2>
              <span className="muted small">
                {e.job} · {ROLE[e.id] ?? 'Rolle: Mitarbeiter'}
              </span>
            </div>
          </div>
          <dl className="kv">
            <dt>Bereich</dt>
            <dd>{e.area === 'lager' ? 'Lager' : 'Touren'}</dd>
            <dt>Sollarbeitszeit</dt>
            <dd>
              {e.weeklyHours.toLocaleString('de-DE')} Std. pro Woche{e.minijob && ' · Minijob'}
            </dd>
            <dt>Arbeitsweise</dt>
            <dd>{MODE_LABEL[e.mode]}</dd>
            <dt>Anmeldung Terminal</dt>
            <dd>
              Ausweiskarte <span className="mono">{badgeNo(e.id)}</span>, PIN gesetzt
            </dd>
            <dt>Dienstliche Nummer</dt>
            <dd className="muted">nicht hinterlegt</dd>
            <dt>Benachrichtigung</dt>
            <dd>{e.mode === 'app' ? 'App-Mitteilung' : e.mode === 'vorgesetzt' ? 'über Vorgesetzte und Aushang' : 'Hinweis am Terminal'}</dd>
          </dl>
          {(role.planEdit || role.privateData) && <CertBox empId={e.id} />}
          {(role.planEdit || role.privateData) && <AvailBox empId={e.id} />}
          {role.planEdit && <RuleBox empId={e.id} />}
          {role.privateData ? (
            <div className="private-box">
              <p className="private-head">
                <Icon name="shield" size={15} /> Private Angaben · Zugriff von {role.person} wurde protokolliert
              </p>
              <dl className="kv">
                <dt>Anschrift</dt>
                <dd>Musterweg {(e.name.length % 9) + 1}, 85999 Musterfing</dd>
                <dt>Notfallkontakt</dt>
                <dd>hinterlegt (Demo)</dd>
                <dt>Geburtsdatum</dt>
                <dd>01.0{(e.name.length % 9) + 1}.19{70 + (e.name.length % 25)}</dd>
              </dl>
            </div>
          ) : (
            <div className="locked">
              <Icon name="shield" size={16} />
              <span>
                <b>Private Angaben</b>
                <small>Adresse, Notfallkontakt, Geburtsdatum sieht nur die Rolle Personal und die Person selbst. Jeder Zugriff wird protokolliert.</small>
              </span>
            </div>
          )}
          <div className="detail-actions">
            <button className="btn btn-sm" onClick={() => toast('Neue Ausweiskarte am Lesegerät vorhalten (Demo)')}>
              Ausweiskarte zuordnen
            </button>
            <button className="btn btn-sm" onClick={() => toast('Geführter Austritt: Zugang sperren, Fristen starten (Demo)')}>
              Austritt starten
            </button>
          </div>
          <p className="box-note">Nicht gespeichert: Sozialversicherungs- und Steuernummer, Bankverbindung, Gehalt, Ausweiskopien. Diese bleiben in der Lohnabrechnung.</p>
        </aside>
      </div>
    </div>
  );
}

function AvailBox({ empId }: { empId: string }) {
  const demo = useDemo();
  const e = emp(empId);
  const a = demo.avail[empId];
  const shifts = (Object.keys(SHIFTS) as ShiftCode[]).filter((c) => SHIFTS[c].area === e.area);
  const cur = a ?? { days: [0, 1, 2, 3, 4, 5], shifts };
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  return (
    <div className="sub-box plan-box">
      <p className="plan-box-head">
        <b>Feste Verfügbarkeit</b>
        <span className="muted small">{a ? availText(a) : 'ohne Einschränkung'}</span>
      </p>
      <div className="day-chips" role="group" aria-label="Tage">
        {DAY_SHORT.map((d, i) => (
          <button
            key={d}
            className={cur.days.includes(i) ? 'on' : ''}
            aria-pressed={cur.days.includes(i)}
            onClick={() => {
              const days = toggle(cur.days, i).sort();
              if (days.length) demo.setAvail(empId, { ...cur, days });
            }}
          >
            {d}
          </button>
        ))}
        <span className="chip-sep" />
        {shifts.map((c) => (
          <button
            key={c}
            className={cur.shifts.includes(c) ? 'on' : ''}
            aria-pressed={cur.shifts.includes(c)}
            onClick={() => {
              const next = toggle(cur.shifts, c);
              if (next.length) demo.setAvail(empId, { ...cur, shifts: next });
            }}
          >
            {SHIFTS[c].label}
          </button>
        ))}
      </div>
      <p className="small muted">
        {a ? (
          <>
            Der Vorschlag plant nur in diesen Zeiten, der Dienstplan warnt sonst.{' '}
            <button className="link small" onClick={() => demo.setAvail(empId, null)}>
              Einschränkung entfernen
            </button>
          </>
        ) : (
          'Alle Tage und Schichten möglich. Zum Einschränken Tage oder Schichten abwählen, ein Grund wird nicht gespeichert.'
        )}
      </p>
    </div>
  );
}

function RuleBox({ empId }: { empId: string }) {
  const demo = useDemo();
  const e = emp(empId);
  const mine = demo.rules.filter((r) => r.a === empId || r.b === empId);
  const [kind, setKind] = useState<RuleKind>('zusammen');
  const others = EMPLOYEES.filter((x) => x.area === e.area && x.id !== empId);
  const [with_, setWith] = useState(others[0]?.id ?? '');
  const text = (k: RuleKind, a: string, b: string) =>
    k === 'pate' ? `${emp(a).first} arbeitet in der Einarbeitung zusammen mit Pate ${emp(b).name}` : `${emp(a).first} und ${emp(b).first} arbeiten gern zusammen`;
  return (
    <div className="sub-box plan-box">
      <p className="plan-box-head">
        <b>Planungsregeln</b>
        <span className="muted small">nur positiv formuliert</span>
      </p>
      {mine.length ? (
        <ul className="rule-list">
          {mine.map((r) => (
            <li key={r.id}>
              <Icon name={r.kind === 'pate' ? 'users' : 'check'} size={15} />
              <span>
                {text(r.kind, r.a, r.b)}
                <small>
                  {RULE_LABEL[r.kind]} · bis {r.until} · angelegt von {r.by}
                </small>
              </span>
              <button
                className="icon-btn"
                aria-label="Regel entfernen"
                onClick={() => {
                  demo.removeRule(r.id);
                  toast('Regel entfernt und protokolliert');
                }}
              >
                <Icon name="x" size={14} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="small muted">Keine Regeln für {e.first}.</p>
      )}
      <div className="rule-add">
        <select value={kind} onChange={(ev) => setKind(ev.target.value as RuleKind)} aria-label="Art der Regel">
          <option value="zusammen">arbeitet gern zusammen mit</option>
          <option value="pate">Einarbeitung mit Pate</option>
        </select>
        <select value={with_} onChange={(ev) => setWith(ev.target.value)} aria-label="Kollege">
          {others.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
        <button
          className="btn btn-sm"
          onClick={() => {
            demo.addRule({ kind, a: empId, b: with_, until: kind === 'pate' ? '31.03.2027' : '31.05.2027' });
            toast('Regel angelegt. Der nächste Vorschlag berücksichtigt sie.');
          }}
        >
          Hinzufügen
        </button>
      </div>
      <p className="small muted">Sichtbar für Planende und die Person selbst. Läuft automatisch ab, jede Änderung wird protokolliert.</p>
    </div>
  );
}

function CertBox({ empId }: { empId: string }) {
  const demo = useDemo();
  const { role } = useRole();
  const e = emp(empId);
  const list = expectedTypes(e)
    .concat(demo.certs.filter((c) => c.emp === empId).map((c) => c.type))
    .filter((t, i, a) => a.indexOf(t) === i && canSee(role.id, t));
  return (
    <div className="sub-box plan-box">
      <p className="plan-box-head">
        <b>Nachweise</b>
        <a className="link small" href="#nachweise">
          Alle Nachweise
        </a>
      </p>
      {list.length ? (
        <ul className="cert-list">
          {list.map((t) => {
            const c = findCert(demo.certs, empId, t);
            const st = certStatus(c);
            return (
              <li key={t}>
                <span>
                  {certType(t).label}
                  {c?.classes && <small className="muted"> · {c.classes}</small>}
                </span>
                <Badge tone={statusTone(st)}>{st === 'ok' || st === 'bald' ? (c?.until ? `bis ${fmtIso(c.until)}` : 'unbefristet') : statusLabel(st, t)}</Badge>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="small muted">Keine Nachweise nötig.</p>
      )}
    </div>
  );
}
