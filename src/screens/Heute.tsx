import { useEffect, useRef, useState } from 'react';
import { LEAD, PROBLEM_REASONS, SHIFTS, Stop, TOURS, WAREHOUSE_TASKS, emp, fmtTime, shiftTime } from '../data';
import { Channel, PUNCH_LABEL, fmtMinutes, useDemo, workStatus, workedMinutes } from '../store';
import { Avatar, Badge, Icon, Sheet, toast } from '../components/ui';
import MyWeek from '../components/MyWeek';
import { certStatus, certType, fmtIso, statusLabel, statusTone } from '../certs';

const APP_USERS = ['jonas', 'tobias', 'julia'];
type Tab = 'heute' | 'plan' | 'zeit' | 'ich';

export default function Heute() {
  const [user, setUser] = useState('jonas');
  const [tab, setTab] = useState<Tab>('heute');
  const e = emp(user);

  return (
    <div className="page device-page">
      <div className="device-intro">
        <p className="eyebrow">Geräte · Add-on</p>
        <h1>Mitarbeiter-App „Heute“</h1>
        <p className="muted">
          Optionale Ergänzung für Mitarbeiter mit Diensthandy oder eigenem Gerät. Gesteuert wird alles in der Verwaltung; wer kein Handy nutzt,
          arbeitet mit Terminal, Papier oder über die Vorgesetzte. Die App zeigt nur den eigenen Tag und liest nichts außerhalb der App.
        </p>
        <div className="persona-pick">
          <span className="muted small">Ansicht als</span>
          {APP_USERS.map((id) => (
            <button
              key={id}
              className={`persona ${user === id ? 'active' : ''}`}
              onClick={() => {
                setUser(id);
                setTab('heute');
              }}
            >
              <Avatar name={emp(id).name} size={26} />
              <span>
                {emp(id).first}
                <small>{emp(id).job}</small>
              </span>
            </button>
          ))}
        </div>
        <ul className="callouts">
          <li>
            <Icon name="shield" size={16} /> Ortung Stufe 0: Es wird nur die Uhrzeit von „Angekommen“ und „Erledigt“ gespeichert.
          </li>
          <li>
            <Icon name="users" size={16} /> Probleme gehen an den Disponenten, bei Abwesenheit an die Teamleitung, dann an die Administratoren.
          </li>
          <li>
            <Icon name="tablet" size={16} /> Dasselbe geht am Terminal oder auf Papier, siehe die anderen Bildschirme.
          </li>
        </ul>
      </div>

      <div className="phone" aria-label="Mitarbeiter-App">
        <div className="phone-notch" />
        <div className="phone-screen">
          <div className="phone-status">
            <span>{fmtTime(useDemo().now)}</span>
            <span className="ps-icons">
              <i />
              <i />
              <i />
            </span>
          </div>
          <div className="phone-body">
            {tab === 'heute' && <TodayTab empId={user} />}
            {tab === 'plan' && (
              <div className="app-pad">
                <h2 className="app-h">Mein Dienstplan</h2>
                <MyWeek empId={user} />
                <a className="app-link" onClick={() => toast('ICS-Kalender-Abo kopiert (Demo)')}>
                  <Icon name="calendar" size={16} /> Im eigenen Kalender abonnieren
                </a>
              </div>
            )}
            {tab === 'zeit' && <TimeTab empId={user} />}
            {tab === 'ich' && <MeTab empId={user} />}
          </div>
          <nav className="phone-tabs" aria-label="App-Navigation">
            {(
              [
                ['heute', 'home', 'Heute'],
                ['plan', 'calendar', 'Plan'],
                ['zeit', 'clock', 'Zeit'],
                ['ich', 'user', 'Ich'],
              ] as [Tab, string, string][]
            ).map(([id, icon, label]) => (
              <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>
                <Icon name={icon} size={21} />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>
      <span className="sr-only">Angezeigte Person: {e.name}</span>
    </div>
  );
}

function TodayTab({ empId }: { empId: string }) {
  const demo = useDemo();
  const e = emp(empId);
  const code = demo.today[empId];
  const shift = code && code !== 'abw' ? SHIFTS[code] : null;
  const punches = demo.punches[empId];
  const status = workStatus(punches);
  const worked = workedMinutes(punches, demo.now);
  const notices = demo.notices.filter((n) => n.emp === empId && !n.read);
  const tour = TOURS.find((t) => t.driver === empId);

  const doPunch = (type: 'kommen' | 'pause' | 'pause_ende' | 'gehen') => {
    demo.punch(empId, type, 'App');
    toast(`${PUNCH_LABEL[type]} um ${fmtTime(demo.now)} erfasst`);
  };

  return (
    <div className="app-pad">
      <div className="app-greet">
        <div>
          <p className="muted small">Montag, 30. November</p>
          <h2 className="app-h">Guten Morgen, {e.first}</h2>
        </div>
        <Badge tone="neutral">
          <Icon name="pin" size={12} /> Keine Ortung
        </Badge>
      </div>

      {notices.map((n) => (
        <div key={n.id} className={`notice ${n.request ? 'notice-req' : ''}`}>
          <Icon name="bell" size={18} />
          <span>{n.text}</span>
          {n.request ? (
            <span className="btn-pair">
              <button
                className="btn btn-sm"
                onClick={() => {
                  demo.answerCover(empId, false);
                  toast('Abgesagt. Ein Grund ist nicht nötig.');
                }}
              >
                Absagen
              </button>
              <button
                className="btn btn-sm btn-primary"
                onClick={() => {
                  demo.answerCover(empId, true);
                  toast('Danke! Die Schicht steht jetzt in deinem Plan.');
                }}
              >
                Zusagen
              </button>
            </span>
          ) : (
            <button className="btn btn-sm" onClick={() => demo.readNotice(n.id)}>
              Gelesen
            </button>
          )}
        </div>
      ))}

      <div className="shift-card">
        <div>
          <span className="muted small">Dein Dienst heute</span>
          <b>{shift ? `${shift.label} · ${shiftTime(shift)}` : 'frei'}</b>
          <span className="small">{tour ? `${tour.name} · ${tour.vehicle.split(' (')[0]}` : 'Lager · Bereich Versand'}</span>
        </div>
        <div className="sc-time">
          <span className="muted small">Arbeitszeit</span>
          <b>{fmtMinutes(worked)}</b>
          <span className={`status-dot st-${status}`}>{STATUS_LABEL[status]}</span>
        </div>
      </div>

      <div className="big-btns">
        <button className="big-btn go" disabled={status === 'arbeitet' || status === 'pause'} onClick={() => doPunch('kommen')}>
          <Icon name="play" size={26} />
          Kommen
        </button>
        <button
          className="big-btn pause"
          disabled={status === 'aus' || status === 'gegangen'}
          onClick={() => doPunch(status === 'pause' ? 'pause_ende' : 'pause')}
        >
          <Icon name="pause" size={26} />
          {status === 'pause' ? 'Weiter' : 'Pause'}
        </button>
        <button className="big-btn stop" disabled={status !== 'arbeitet'} onClick={() => doPunch('gehen')}>
          <Icon name="stop" size={24} />
          Gehen
        </button>
      </div>

      {tour ? <TourBlock tourId={tour.id} working={status === 'arbeitet'} /> : shift ? <TaskBlock /> : null}
    </div>
  );
}

const STATUS_LABEL = { aus: 'nicht eingestempelt', arbeitet: 'bei der Arbeit', pause: 'in Pause', gegangen: 'Feierabend' };

function TourBlock({ tourId, working }: { tourId: string; working: boolean }) {
  const demo = useDemo();
  const tour = TOURS.find((t) => t.id === tourId)!;
  const [proofFor, setProofFor] = useState<Stop | null>(null);
  const [problemFor, setProblemFor] = useState<Stop | null>(null);
  const [showAll, setShowAll] = useState(false);
  const st = (s: Stop) => demo.stops[s.id]?.status ?? 'offen';
  const next = tour.stops.find((s) => st(s) === 'offen' || st(s) === 'angekommen');
  const done = tour.stops.filter((s) => st(s) === 'erledigt' || st(s) === 'problem').length;

  return (
    <div className="tour-block">
      <div className="tb-head">
        <h3>Deine Tour</h3>
        <span className="muted small">
          {done} von {tour.stops.length} Stopps
        </span>
      </div>
      <div className="progress">
        <i style={{ width: `${(done / tour.stops.length) * 100}%` }} />
      </div>

      {next ? (
        <div className="next-stop">
          <span className="ns-label">
            Nächster Stopp · {tour.stops.indexOf(next) + 1}
            {st(next) === 'angekommen' && <Badge tone="info">angekommen {fmtTime(demo.stops[next.id].at!)}</Badge>}
          </span>
          <b className="ns-name">{next.customer}</b>
          <span>
            {next.street}, {next.city}
          </span>
          <span className="ns-meta">
            <Icon name="clock" size={14} /> {next.window} · {next.service}
          </span>
          {next.note && (
            <span className="ns-note">
              <Icon name="info" size={14} /> {next.note}
            </span>
          )}
          {!working && <p className="hint">Bitte zuerst „Kommen“ tippen.</p>}
          <div className="ns-actions">
            <button className="btn" disabled={!working} onClick={() => toast('Öffnet die Navi-App des Geräts (Demo)')}>
              <Icon name="nav" size={16} /> Navigation
            </button>
            {st(next) === 'offen' ? (
              <button
                className="btn btn-primary"
                disabled={!working}
                onClick={() => demo.setStop(next.id, { status: 'angekommen', at: demo.now, via: 'App' })}
              >
                <Icon name="pin" size={16} /> Angekommen
              </button>
            ) : (
              <button className="btn btn-primary" onClick={() => setProofFor(next)}>
                <Icon name="check" size={16} /> Erledigt
              </button>
            )}
          </div>
          <button className="btn btn-quiet btn-block" disabled={!working} onClick={() => setProblemFor(next)}>
            <Icon name="alert" size={16} /> Problem melden
          </button>
        </div>
      ) : (
        <div className="next-stop done-all">
          <Icon name="check" size={28} />
          <b>Alle Stopps erledigt</b>
          <span className="muted small">Offene Probleme werden zu Aufgaben für morgen.</span>
        </div>
      )}

      <button className="app-link" onClick={() => setShowAll(!showAll)}>
        {showAll ? 'Weniger anzeigen' : 'Alle Stopps anzeigen'}
      </button>
      {showAll && (
        <ol className="stop-list">
          {tour.stops.map((s, i) => (
            <li key={s.id} className={`sl-${st(s)}`}>
              <span className="sl-n">{st(s) === 'erledigt' ? <Icon name="check" size={14} /> : st(s) === 'problem' ? '!' : i + 1}</span>
              <span>
                <b>{s.customer}</b>
                <small>
                  {s.window} · {s.street}
                </small>
              </span>
            </li>
          ))}
        </ol>
      )}

      {proofFor && (
        <ProofSheet
          stop={proofFor}
          onClose={() => setProofFor(null)}
          onDone={(proof) => {
            demo.setStop(proofFor.id, { status: 'erledigt', at: demo.now, proof, via: 'App' });
            setProofFor(null);
            toast(`Stopp „${proofFor.customer}“ erledigt`);
          }}
        />
      )}
      {problemFor && (
        <ProblemSheet
          stop={problemFor}
          onClose={() => setProblemFor(null)}
          onDone={(reason) => {
            demo.setStop(problemFor.id, { status: 'problem', at: demo.now, problem: reason, via: 'App' });
            setProblemFor(null);
            toast('Meldung an die Disposition gesendet');
          }}
        />
      )}
    </div>
  );
}

function ProofSheet({ stop, onClose, onDone }: { stop: Stop; onClose: () => void; onDone: (p: string) => void }) {
  const [ok, setOk] = useState(false);
  const [code, setCode] = useState('');
  return (
    <Sheet title={`Nachweis: ${stop.proof}`} onClose={onClose}>
      <p className="muted small">
        {stop.customer} · {stop.service}
      </p>
      {stop.proof === 'Unterschrift' && (
        <>
          <SignaturePad onChange={setOk} />
          <p className="muted small">Unterschrift des Empfängers. Name in Druckbuchstaben optional.</p>
        </>
      )}
      {stop.proof === 'Foto' && (
        <button className={`photo-slot ${ok ? 'taken' : ''}`} onClick={() => setOk(true)}>
          <Icon name="camera" size={28} />
          {ok ? 'Foto aufgenommen (Demo)' : 'Foto der Ablage aufnehmen'}
        </button>
      )}
      {stop.proof === 'Code' && (
        <label className="field">
          <span>Abholcode des Kunden</span>
          <input
            inputMode="numeric"
            maxLength={4}
            value={code}
            placeholder="4 Ziffern"
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, '');
              setCode(v);
              setOk(v.length === 4);
            }}
          />
        </label>
      )}
      <button className="btn btn-primary btn-block" disabled={!ok} onClick={() => onDone(stop.proof)}>
        <Icon name="check" size={16} /> Stopp abschließen
      </button>
    </Sheet>
  );
}

function SignaturePad({ onChange }: { onChange: (has: boolean) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  useEffect(() => {
    const c = ref.current!;
    const ratio = window.devicePixelRatio || 1;
    c.width = c.offsetWidth * ratio;
    c.height = c.offsetHeight * ratio;
    const ctx = c.getContext('2d')!;
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1b2a33';
  }, []);
  const pos = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };
  return (
    <canvas
      ref={ref}
      className="sigpad"
      aria-label="Unterschriftsfeld"
      onPointerDown={(e) => {
        drawing.current = true;
        const ctx = ref.current!.getContext('2d')!;
        ctx.beginPath();
        ctx.moveTo(...pos(e));
        ref.current!.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!drawing.current) return;
        const ctx = ref.current!.getContext('2d')!;
        ctx.lineTo(...pos(e));
        ctx.stroke();
        onChange(true);
      }}
      onPointerUp={() => (drawing.current = false)}
    />
  );
}

function ProblemSheet({ stop, onClose, onDone }: { stop: Stop; onClose: () => void; onDone: (r: string) => void }) {
  const [reason, setReason] = useState('');
  const [photo, setPhoto] = useState(false);
  return (
    <Sheet title="Problem melden" onClose={onClose}>
      <p className="muted small">{stop.customer}</p>
      <div className="choice-list">
        {PROBLEM_REASONS.map((r) => (
          <button key={r.code} className={`choice ${reason === r.label ? 'active' : ''}`} onClick={() => setReason(r.label)}>
            {r.label}
          </button>
        ))}
      </div>
      <button className={`photo-slot small ${photo ? 'taken' : ''}`} onClick={() => setPhoto(true)}>
        <Icon name="camera" size={20} /> {photo ? 'Foto angehängt' : 'Foto hinzufügen (optional)'}
      </button>
      <p className="muted small">Geht an den Disponenten. Ist niemand eingeteilt: an {LEAD.name} (Teamleitung), dann an die Administratoren.</p>
      <button className="btn btn-primary btn-block" disabled={!reason} onClick={() => onDone(reason)}>
        <Icon name="send" size={16} /> Melden
      </button>
    </Sheet>
  );
}

function TaskBlock() {
  const demo = useDemo();
  const done = WAREHOUSE_TASKS.filter((t) => demo.tasksDone[t.id]).length;
  return (
    <div className="tour-block">
      <div className="tb-head">
        <h3>Deine Aufgaben · Lager Früh</h3>
        <span className="muted small">
          {done} von {WAREHOUSE_TASKS.length}
        </span>
      </div>
      <div className="progress">
        <i style={{ width: `${(done / WAREHOUSE_TASKS.length) * 100}%` }} />
      </div>
      <ul className="task-list">
        {WAREHOUSE_TASKS.map((t) => (
          <li key={t.id} className={demo.tasksDone[t.id] ? 'done' : ''}>
            <button className="task-check" aria-pressed={!!demo.tasksDone[t.id]} onClick={() => demo.toggleTask(t.id)}>
              {demo.tasksDone[t.id] && <Icon name="check" size={16} stroke={3} />}
            </button>
            <span>
              <b>{t.title}</b>
              <small>
                {t.time} · {t.detail}
              </small>
            </span>
          </li>
        ))}
      </ul>
      <p className="muted small">Auswertung nur je Schicht und Bereich, nie pro Person.</p>
    </div>
  );
}

function TimeTab({ empId }: { empId: string }) {
  const demo = useDemo();
  const [leave, setLeave] = useState(false);
  const [from, setFrom] = useState('2026-12-21');
  const [to, setTo] = useState('2026-12-23');
  const punches = demo.punches[empId] ?? [];
  const requests = demo.leaveRequests.filter((r) => r.emp === empId);
  const worked = workedMinutes(punches, demo.now);
  return (
    <div className="app-pad">
      <h2 className="app-h">Meine Zeit</h2>
      <div className="kpis">
        <div>
          <span>Soll November</span>
          <b>161:00</b>
        </div>
        <div>
          <span>Ist November</span>
          <b>164:30</b>
        </div>
        <div>
          <span>Saldo</span>
          <b className="pos">+3:30</b>
        </div>
      </div>
      <h4>Heute</h4>
      {punches.length ? (
        <ul className="punch-list">
          {punches.map((p, i) => (
            <li key={i}>
              <b>{fmtTime(p.at)}</b> {PUNCH_LABEL[p.type]} <span className="muted">· {channelText(p.via, p.by)}</span>
            </li>
          ))}
          <li className="muted">Summe ohne Pausen: {fmtMinutes(worked)}</li>
        </ul>
      ) : (
        <p className="empty-note">Heute noch keine Buchung.</p>
      )}
      <h4>Urlaub 2026</h4>
      <div className="leave-bar">
        <i style={{ width: '70%' }} />
        <i className="planned" style={{ width: '6.7%' }} />
      </div>
      <p className="small">
        30 Tage Anspruch · 21 genommen · 2 geplant · <b>7 übrig</b>
      </p>
      {requests.map((r, i) => (
        <div key={i} className="notice notice-info">
          <Icon name="clock" size={16} />
          <span>
            Urlaub {new Date(r.from).toLocaleDateString('de-DE')} bis {new Date(r.to).toLocaleDateString('de-DE')} wartet auf Freigabe durch{' '}
            {LEAD.name}.
          </span>
        </div>
      ))}
      <button className="btn btn-block" onClick={() => setLeave(true)}>
        <Icon name="calendar" size={16} /> Urlaub beantragen
      </button>
      {leave && (
        <Sheet title="Urlaub beantragen" onClose={() => setLeave(false)}>
          <div className="field-row">
            <label className="field">
              <span>Von</span>
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label className="field">
              <span>Bis</span>
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
          </div>
          <p className="muted small">Ein Grund ist nicht nötig. Die Teamleitung sieht im Plan nur „abwesend“.</p>
          <button
            className="btn btn-primary btn-block"
            onClick={() => {
              demo.requestLeave(empId, from, to);
              setLeave(false);
              toast('Antrag gesendet');
            }}
          >
            <Icon name="send" size={16} /> Antrag senden
          </button>
        </Sheet>
      )}
    </div>
  );
}

export function channelText(via: Channel, by?: string) {
  return by ? `erfasst von ${by}` : via;
}

function MeTab({ empId }: { empId: string }) {
  const demo = useDemo();
  const e = emp(empId);
  const rows = [
    ['Arbeitszeiten', 'Gesetzliche Aufzeichnung', '2 Jahre'],
    ['Dienstplan und Touren', 'Durchführung des Arbeitsverhältnisses', 'mit der Tour'],
    ['Liefernachweise', 'Nachweis gegenüber Kunden', '1 Jahr'],
    ['Nachweise (Führerschein, Unterweisungen)', 'Einsatzplanung und Arbeitsschutz, keine Kopien', '1–2 Jahre nach Ablauf'],
    ['Private Angaben', 'nur Personalabteilung und du', '6 Monate nach Austritt'],
    ['Ortung', 'nicht erfasst (Stufe 0)', '–'],
  ];
  return (
    <div className="app-pad">
      <h2 className="app-h">Meine Daten</h2>
      <div className="me-card">
        <Avatar name={e.name} size={44} />
        <span>
          <b>{e.name}</b>
          <small>
            {e.job}
          </small>
        </span>
      </div>
      <h4>Meine Nachweise</h4>
      <ul className="data-list">
        {demo.certs
          .filter((c) => c.emp === empId)
          .map((c) => {
            const st = certStatus(c);
            return (
              <li key={c.type}>
                <b>{certType(c.type).label}</b>
                <span className="muted">{c.classes ? `Klassen ${c.classes}` : `gesehen ${fmtIso(c.seen)}`}</span>
                <span className="dl-del">
                  <Badge tone={statusTone(st)}>{st === 'ok' || st === 'bald' ? (c.until ? `${certType(c.type).isCheck ? 'nächste' : 'bis'} ${fmtIso(c.until)}` : 'unbefristet') : statusLabel(st, c.type)}</Badge>
                </span>
              </li>
            );
          })}
      </ul>
      <h4>Was über dich gespeichert ist</h4>
      <ul className="data-list">
        {rows.map(([a, b, c]) => (
          <li key={a}>
            <b>{a}</b>
            <span className="muted">{b}</span>
            <span className="dl-del">Löschung: {c}</span>
          </li>
        ))}
      </ul>
      <h4>Zuletzt angesehen</h4>
      <ul className="data-list">
        <li>
          <b>{LEAD.name}</b>
          <span className="muted">Teamleitung · Zeiten freigegeben</span>
          <span className="dl-del">27.11. 15:42</span>
        </li>
        <li>
          <b>Personalabteilung</b>
          <span className="muted">Urlaubskonto geprüft</span>
          <span className="dl-del">12.11. 09:10</span>
        </li>
      </ul>
      <button className="btn btn-block" onClick={() => toast('Export als Datei erstellt (Demo, Art. 15 und 20 DSGVO)')}>
        <Icon name="doc" size={16} /> Meine Daten herunterladen
      </button>
      <div className="lang-row">
        <span className="muted small">Sprache</span>
        <span className="seg">
          <button className="active">Deutsch</button>
          <button onClick={() => toast('English (Demo)')}>English</button>
        </span>
      </div>
    </div>
  );
}
