import { useEffect, useState } from 'react';
import { COMPANY, EMPLOYEES, LEAD, MODE_LABEL, PROBLEM_REASONS, TODAY, TOURS, emp, fmtTime } from '../data';
import { PUNCH_LABEL, PunchType, fmtMinutes, useDemo, workStatus, workedMinutes } from '../store';
import { Avatar, Badge, Icon, Sheet, toast } from '../components/ui';
import MyWeek from '../components/MyWeek';
import { addMonths, certStatus, findCert, fmtIso, isoDate } from '../certs';

type Who = { kind: 'emp'; id: string } | { kind: 'lead' };
type View = 'idle' | 'pin' | 'qr' | 'session' | 'done';

const TERMINAL_PEOPLE = EMPLOYEES.filter((e) => e.mode !== 'app');
const IDLE_SECONDS = 30;

export default function Terminal() {
  const demo = useDemo();
  const [view, setView] = useState<View>('idle');
  const [who, setWho] = useState<Who | null>(null);
  const [doneMsg, setDoneMsg] = useState('');
  const [left, setLeft] = useState(IDLE_SECONDS);

  const login = (w: Who) => {
    setWho(w);
    setView('session');
    setLeft(IDLE_SECONDS);
  };
  const logout = () => {
    setWho(null);
    setView('idle');
  };

  // Shared devices log out automatically.
  useEffect(() => {
    if (view !== 'session' && view !== 'done') return;
    const iv = setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(iv);
  }, [view]);
  useEffect(() => {
    if (view === 'session' && left <= 0) logout();
    if (view === 'done' && left <= IDLE_SECONDS - 4) logout();
  }, [left, view]);

  const touch = () => setLeft(IDLE_SECONDS);

  const finish = (msg: string) => {
    setDoneMsg(msg);
    setView('done');
    setLeft(IDLE_SECONDS);
  };

  return (
    <div className="page device-page terminal-page">
      <div className="device-intro">
        <p className="eyebrow">Geräte · Terminal</p>
        <h1>Terminal am Standort</h1>
        <p className="muted">
          Ein handelsübliches Android-Tablet am Eingang mit RFID-Leser. Anmeldung mit Ausweiskarte, QR-Ausweis oder kurzer PIN. Keine
          Biometrie: Fingerabdruck und Gesicht sind besondere Daten nach Art. 9 DSGVO und werden nicht angeboten.
        </p>
        <div className="demo-box">
          <b className="small">Demo: Ausweiskarte vorhalten</b>
          <div className="chip-wrap">
            {TERMINAL_PEOPLE.map((e) => (
              <button key={e.id} className="chip" onClick={() => login({ kind: 'emp', id: e.id })} title={MODE_LABEL[e.mode]}>
                <Avatar name={e.name} size={20} /> {e.first}
                <StatusMini status={workStatus(demo.punches[e.id])} />
              </button>
            ))}
            <button className="chip chip-lead" onClick={() => login({ kind: 'lead' })}>
              <Avatar name={LEAD.name} size={20} /> {LEAD.first} <small>Teamleitung</small>
            </button>
          </div>
          <p className="muted small">PINs für die Demo: Aylin 1111, Mehmet 2323, Andrea 9999 (alle anderen in den Demodaten).</p>
        </div>
        <ul className="callouts">
          <li>
            <Icon name="users" size={16} /> Vorgesetzte erfassen für ihre Kolonne. Das Protokoll zeigt, wer erfasst hat; die Person bestätigt später.
          </li>
          <li>
            <Icon name="bell" size={16} /> Planänderungen erscheinen bei der nächsten Anmeldung und müssen bestätigt werden.
          </li>
          <li>
            <Icon name="doc" size={16} /> Papier-Tourblätter werden hier per QR-Code zurückgemeldet.
          </li>
        </ul>
      </div>

      <div className="tablet" onPointerDown={touch}>
        <div className="tablet-screen">
          <div className="t-top">
            <span className="t-brand">
              <span className="t-company">{COMPANY.short}</span>
              <span className="muted">{COMPANY.site}</span>
            </span>
            <span className="t-clock-sm">{fmtTime(demo.now)}</span>
          </div>

          {view === 'idle' && <Idle now={demo.now} onPin={() => setView('pin')} onQr={() => setView('qr')} />}
          {view === 'pin' && <PinPad onCancel={() => setView('idle')} onLogin={login} />}
          {view === 'qr' && <QrScan onCancel={() => setView('idle')} onLogin={login} />}
          {view === 'session' && who?.kind === 'emp' && <EmpSession id={who.id} left={left} onLogout={logout} onDone={finish} />}
          {view === 'session' && who?.kind === 'lead' && <LeadSession left={left} onLogout={logout} onDone={finish} />}
          {view === 'done' && (
            <div className="t-done" onClick={logout}>
              <span className="t-done-icon">
                <Icon name="check" size={44} stroke={3} />
              </span>
              <h2>{doneMsg}</h2>
              <p className="muted">Automatische Abmeldung …</p>
            </div>
          )}

          <div className="t-foot">
            <span>
              <Icon name="shield" size={14} /> Keine Biometrie · keine Ortung
            </span>
            <span className="t-pc">
              Parto <b>Plan</b>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusMini({ status }: { status: ReturnType<typeof workStatus> }) {
  if (status === 'aus') return null;
  return <span className={`dot-mini st-${status}`} title={status} />;
}

function Idle({ now, onPin, onQr }: { now: Date; onPin: () => void; onQr: () => void }) {
  return (
    <div className="t-idle">
      <div className="t-clock">{fmtTime(now)}</div>
      <div className="t-date">Montag, 30. November 2026</div>
      <div className="t-reader">
        <span className="t-reader-icon">
          <Icon name="card" size={38} />
        </span>
        <span>
          <b>Ausweis an das Lesegerät halten</b>
          <small>oder anmelden mit</small>
        </span>
      </div>
      <div className="t-alt">
        <button className="t-btn" onClick={onPin}>
          <Icon name="grid" size={22} /> PIN
        </button>
        <button className="t-btn" onClick={onQr}>
          <Icon name="qr" size={22} /> QR-Ausweis
        </button>
      </div>
    </div>
  );
}

function PinPad({ onCancel, onLogin }: { onCancel: () => void; onLogin: (w: Who) => void }) {
  const [pin, setPin] = useState('');
  const [err, setErr] = useState(false);
  const press = (d: string) => {
    setErr(false);
    const p = (pin + d).slice(0, 4);
    setPin(p);
    if (p.length === 4) {
      const e = EMPLOYEES.find((x) => x.pin === p);
      if (e) onLogin({ kind: 'emp', id: e.id });
      else if (p === LEAD.pin) onLogin({ kind: 'lead' });
      else {
        setErr(true);
        setTimeout(() => setPin(''), 400);
      }
    }
  };
  return (
    <div className="t-pin">
      <h2>PIN eingeben</h2>
      <div className={`pin-dots ${err ? 'shake' : ''}`}>
        {[0, 1, 2, 3].map((i) => (
          <i key={i} className={i < pin.length ? 'on' : ''} />
        ))}
      </div>
      {err && <p className="t-err">PIN unbekannt. Bitte erneut versuchen.</p>}
      <div className="pin-grid">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} onClick={() => press(d)}>
            {d}
          </button>
        ))}
        <button className="pin-x" onClick={onCancel}>
          Abbrechen
        </button>
        <button onClick={() => press('0')}>0</button>
        <button className="pin-x" onClick={() => setPin(pin.slice(0, -1))}>
          Löschen
        </button>
      </div>
    </div>
  );
}

function QrScan({ onCancel, onLogin }: { onCancel: () => void; onLogin: (w: Who) => void }) {
  return (
    <div className="t-qr">
      <div className="viewfinder">
        <i />
        <span className="scanline" />
      </div>
      <p>QR-Ausweis vor die Kamera halten</p>
      <div className="t-alt">
        <button className="t-btn" onClick={() => onLogin({ kind: 'emp', id: 'mehmet' })}>
          Demo: Ausweis von Mehmet erkannt
        </button>
        <button className="t-btn ghost" onClick={onCancel}>
          Abbrechen
        </button>
      </div>
    </div>
  );
}

function EmpSession({ id, left, onLogout, onDone }: { id: string; left: number; onLogout: () => void; onDone: (m: string) => void }) {
  const demo = useDemo();
  const e = emp(id);
  const status = workStatus(demo.punches[id]);
  const notices = demo.notices.filter((n) => n.emp === id && !n.read);
  const [sheet, setSheet] = useState<'plan' | 'urlaub' | 'tour' | null>(null);
  const tour = TOURS.find((t) => t.driver === id);
  const last = demo.punches[id]?.slice(-1)[0];

  const doPunch = (type: PunchType) => {
    demo.punch(id, type, 'Terminal');
    const msgs: Record<PunchType, string> = {
      kommen: `Guten Morgen, ${e.first}! Kommen um ${fmtTime(demo.now)} gebucht.`,
      pause: `Pause ab ${fmtTime(demo.now)} gebucht.`,
      pause_ende: `Weiter geht's, ${e.first}. Pause beendet.`,
      gehen: `Schönen Feierabend, ${e.first}! Gehen um ${fmtTime(demo.now)}.`,
    };
    onDone(msgs[type]);
  };

  return (
    <div className="t-session">
      <div className="t-hello">
        <Avatar name={e.name} size={52} />
        <div>
          <h2>Hallo {e.first}</h2>
          <span className="muted">
            {status === 'aus' && 'Noch nicht eingestempelt'}
            {status === 'arbeitet' && `Eingestempelt seit ${fmtTime(last!.at)} · ${fmtMinutes(workedMinutes(demo.punches[id], demo.now))}`}
            {status === 'pause' && `In Pause seit ${fmtTime(last!.at)}`}
            {status === 'gegangen' && `Ausgestempelt um ${fmtTime(last!.at)}`}
            {last?.by && ` · erfasst von ${last.by}`}
          </span>
        </div>
        <button className="t-logout" onClick={onLogout}>
          Abmelden <small>{left} s</small>
        </button>
      </div>

      {notices.length > 0 ? (
        <div className="t-notices">
          <h3>
            <Icon name="bell" size={20} /> Neue Mitteilung
          </h3>
          {notices.map((n) => (
            <div key={n.id} className="t-notice">
              <span>{n.text}</span>
              <button
                className="t-btn primary"
                onClick={() => {
                  demo.readNotice(n.id);
                  toast('Kenntnisnahme gespeichert');
                }}
              >
                Gelesen
              </button>
            </div>
          ))}
          <p className="muted small">Bitte zuerst bestätigen. Die Teamleitung sieht, dass die Änderung angekommen ist.</p>
        </div>
      ) : (
        <>
          <div className="t-big">
            <button className="t-bigbtn go" disabled={status === 'arbeitet' || status === 'pause'} onClick={() => doPunch('kommen')}>
              <Icon name="play" size={34} /> Kommen
            </button>
            <button
              className="t-bigbtn pause"
              disabled={status === 'aus' || status === 'gegangen'}
              onClick={() => doPunch(status === 'pause' ? 'pause_ende' : 'pause')}
            >
              <Icon name="pause" size={34} /> {status === 'pause' ? 'Pause beenden' : 'Pause'}
            </button>
            <button className="t-bigbtn stop" disabled={status !== 'arbeitet'} onClick={() => doPunch('gehen')}>
              <Icon name="stop" size={30} /> Gehen
            </button>
          </div>
          <div className="t-tiles">
            <button className="t-tile" onClick={() => setSheet('plan')}>
              <Icon name="calendar" size={22} /> Mein Dienstplan
            </button>
            <button className="t-tile" onClick={() => setSheet('urlaub')}>
              <Icon name="sparkle" size={22} /> Urlaub beantragen
            </button>
            <button className="t-tile" onClick={() => setSheet('tour')} disabled={!tour}>
              <Icon name="qr" size={22} /> Tourblatt zurückmelden
            </button>
          </div>
        </>
      )}

      {sheet === 'plan' && (
        <Sheet title={`Dienstplan ${e.first}`} onClose={() => setSheet(null)}>
          <MyWeek empId={id} />
        </Sheet>
      )}
      {sheet === 'urlaub' && (
        <Sheet title="Urlaub beantragen" onClose={() => setSheet(null)}>
          <p className="small">Noch 7 Tage Urlaub für 2026.</p>
          <div className="choice-list">
            {['21.12. bis 23.12.2026', '28.12. bis 30.12.2026', '04.01. bis 08.01.2027'].map((r) => (
              <button
                key={r}
                className="choice"
                onClick={() => {
                  demo.requestLeave(id, '2026-12-21', '2026-12-23');
                  setSheet(null);
                  onDone(`Urlaubsantrag ${r} gesendet. ${LEAD.name} entscheidet.`);
                }}
              >
                {r}
              </button>
            ))}
          </div>
          <p className="muted small">Am Terminal gibt es feste Vorschläge; andere Zeiträume über die Teamleitung.</p>
        </Sheet>
      )}
      {sheet === 'tour' && tour && (
        <TourReturn
          tourId={tour.id}
          onClose={() => setSheet(null)}
          onDone={(n) => {
            setSheet(null);
            onDone(`Tourblatt zurückgemeldet: ${n} Stopps übernommen.`);
          }}
        />
      )}
    </div>
  );
}

function TourReturn({ tourId, onClose, onDone }: { tourId: string; onClose: () => void; onDone: (n: number) => void }) {
  const demo = useDemo();
  const tour = TOURS.find((t) => t.id === tourId)!;
  const [scanned, setScanned] = useState(false);
  const [rows, setRows] = useState(() =>
    tour.stops.map((s, i) => ({ id: s.id, done: i < 4, problem: i === 4 ? 'A' : '', time: ['08:05', '09:12', '10:01', '11:20', '12:15', ''][i] ?? '' })),
  );
  const upd = (i: number, patch: Partial<(typeof rows)[number]>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  return (
    <Sheet title="Tourblatt zurückmelden" onClose={onClose} wide>
      {!scanned ? (
        <div className="t-qr in-sheet">
          <div className="viewfinder small">
            <i />
            <span className="scanline" />
          </div>
          <p>QR-Code oben rechts auf dem Tourblatt vor die Kamera halten.</p>
          <button className="btn btn-primary" onClick={() => setScanned(true)}>
            Demo: Blatt {tour.name.split(' ·')[0]} vom 30.11. erkannt
          </button>
        </div>
      ) : (
        <>
          <p className="small">
            Bitte die Haken vom Blatt übernehmen. Abweichungen hier eintragen. <b>Problemcodes:</b>{' '}
            {PROBLEM_REASONS.map((p) => `${p.code} ${p.label}`).join(' · ')}
          </p>
          <table className="return-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Kunde</th>
                <th>Erledigt</th>
                <th>Problem</th>
                <th>Ankunft</th>
              </tr>
            </thead>
            <tbody>
              {tour.stops.map((s, i) => (
                <tr key={s.id}>
                  <td>{i + 1}</td>
                  <td>
                    <b>{s.customer}</b>
                    <small>{s.window}</small>
                  </td>
                  <td>
                    <button className={`task-check ${rows[i].done ? 'on' : ''}`} onClick={() => upd(i, { done: !rows[i].done, problem: '' })}>
                      {rows[i].done && <Icon name="check" size={16} stroke={3} />}
                    </button>
                  </td>
                  <td>
                    <select value={rows[i].problem} onChange={(e) => upd(i, { problem: e.target.value, done: false })}>
                      <option value="">–</option>
                      {PROBLEM_REASONS.map((p) => (
                        <option key={p.code} value={p.code}>
                          {p.code}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input className="time-in" value={rows[i].time} placeholder="--:--" onChange={(e) => upd(i, { time: e.target.value })} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button
            className="btn btn-primary btn-block"
            onClick={() => {
              let n = 0;
              rows.forEach((r) => {
                if (r.done || r.problem) {
                  n++;
                  const [h, m] = (r.time || '00:00').split(':').map(Number);
                  const at = new Date(2026, 10, 30, h || 0, m || 0);
                  const label = PROBLEM_REASONS.find((p) => p.code === r.problem)?.label;
                  demo.setStop(r.id, r.done ? { status: 'erledigt', at, via: 'Papier', proof: 'Unterschrift auf Papier' } : { status: 'problem', at, via: 'Papier', problem: label });
                }
              });
              demo.addLog(emp(tour.driver).name, `Tourblatt ${tour.id} am Terminal zurückgemeldet (${n} Stopps)`);
              onDone(n);
            }}
          >
            <Icon name="check" size={16} /> Übernehmen
          </button>
        </>
      )}
    </Sheet>
  );
}

function LeadSession({ left, onLogout, onDone }: { left: number; onLogout: () => void; onDone: (m: string) => void }) {
  const demo = useDemo();
  const crew = EMPLOYEES.filter((e) => e.area === 'lager');
  const [sel, setSel] = useState<string[]>(crew.filter((e) => e.mode === 'vorgesetzt').map((e) => e.id));
  const toggle = (id: string) => setSel(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]);
  const checks = EMPLOYEES.filter((e) => {
    const c = findCert(demo.certs, e.id, 'fs_kontrolle');
    return c && certStatus(c) === 'abgelaufen';
  });

  const book = (type: PunchType) => {
    sel.forEach((id) => demo.punch(id, type, 'Vorgesetzte', LEAD.name));
    onDone(`${PUNCH_LABEL[type]} für ${sel.length} ${sel.length === 1 ? 'Person' : 'Personen'} gebucht.`);
  };

  return (
    <div className="t-session">
      <div className="t-hello">
        <Avatar name={LEAD.name} size={52} />
        <div>
          <h2>Kolonne erfassen</h2>
          <span className="muted">
            {LEAD.name} · {LEAD.job}
          </span>
        </div>
        <button className="t-logout" onClick={onLogout}>
          Abmelden <small>{left} s</small>
        </button>
      </div>
      <div className="crew-grid">
        {crew.map((e) => {
          const st = workStatus(demo.punches[e.id]);
          return (
            <button key={e.id} className={`crew ${sel.includes(e.id) ? 'on' : ''}`} onClick={() => toggle(e.id)}>
              <span className="crew-check">{sel.includes(e.id) && <Icon name="check" size={14} stroke={3} />}</span>
              <Avatar name={e.name} size={30} />
              <span>
                <b>{e.name}</b>
                <small>
                  {st === 'aus' ? 'nicht da' : st === 'arbeitet' ? 'da' : st === 'pause' ? 'Pause' : 'gegangen'}
                  {e.mode === 'vorgesetzt' && ' · ohne Gerät'}
                </small>
              </span>
            </button>
          );
        })}
      </div>
      <div className="t-big compact">
        <button className="t-bigbtn go" disabled={!sel.length} onClick={() => book('kommen')}>
          <Icon name="play" size={26} /> Kommen ({sel.length})
        </button>
        <button className="t-bigbtn pause" disabled={!sel.length} onClick={() => book('pause')}>
          <Icon name="pause" size={26} /> Pause
        </button>
        <button className="t-bigbtn stop" disabled={!sel.length} onClick={() => book('gehen')}>
          <Icon name="stop" size={24} /> Gehen
        </button>
      </div>
      {checks.length > 0 && (
        <div className="t-notices t-checks">
          <h3>
            <Icon name="cert" size={20} /> Führerscheinkontrolle fällig
          </h3>
          {checks.map((e) => (
            <div key={e.id} className="t-notice">
              <span>
                <b>{e.name}</b> · fällig am {fmtIso(findCert(demo.certs, e.id, 'fs_kontrolle')?.until ?? null)}. Original ansehen, keine Kopie.
              </span>
              <button
                className="t-btn primary"
                onClick={() => {
                  const next = isoDate(addMonths(TODAY, 6));
                  demo.renewCert(e.id, 'fs_kontrolle', next, LEAD.name);
                  onDone(`Kontrolle für ${e.first} bestätigt. Nächste am ${fmtIso(next)}.`);
                }}
              >
                Original gesehen
              </button>
            </div>
          ))}
        </div>
      )}
      <p className="muted small t-note">
        <Badge tone="info">Protokoll</Badge> Jede Buchung wird als „erfasst von {LEAD.name}“ gespeichert. Die Person bestätigt am Terminal oder mit
        Unterschrift auf dem Monatsnachweis.
      </p>
    </div>
  );
}
