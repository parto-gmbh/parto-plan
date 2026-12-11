import { useMemo, useState } from 'react';
import { Area, COMPANY, DAY_SHORT, DEMAND, EMPLOYEES, LEAD, PLAN_WEEK, QUAL_LABEL, SHIFTS, ShiftCode, WISHES, dayDate, emp, fmtDate, fmtTime, shiftTime } from '../data';
import { KIND_LABEL, RosterWarning, availText, checkPlan, isAbsent, key, plannedHours, suggest, wishFor } from '../roster';
import { useDemo } from '../store';
import { useRole } from '../role';
import { Avatar, Badge, Icon, Logo, Sheet, printPage, toast } from '../components/ui';
import { certType, expectedTypes, findCert, hasQual, validOn } from '../certs';

const AREAS: { id: Area; label: string; shifts: ShiftCode[] }[] = [
  { id: 'lager', label: 'Lager', shifts: ['F', 'S'] },
  { id: 'touren', label: 'Touren', shifts: ['T'] },
];

type PanelTab = 'pruefen' | 'wuensche' | 'protokoll';

export default function Dienstplan() {
  const demo = useDemo();
  const ro = !useRole().role.planEdit;
  const { plan, published, overrides, shortNotice } = demo;
  const ctx = useMemo(() => ({ avail: demo.avail, rules: demo.rules, certs: demo.certs }), [demo.avail, demo.rules, demo.certs]);
  const warnings = useMemo(() => checkPlan(plan, ctx), [plan, ctx]);
  const [open, setOpen] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<string[]>([]);
  const [tab, setTab] = useState<PanelTab>('pruefen');
  const [overrideFor, setOverrideFor] = useState<RosterWarning | null>(null);
  const [confirm, setConfirm] = useState(false);

  const blockingOpen = warnings.filter((w) => w.blocking && !overrides[w.id]);
  const cellWarn = (k: string) => warnings.some((w) => w.cells.includes(k) && !overrides[w.id] && (w.kind === 'recht' || w.kind === 'nachweis' || w.kind === 'wunsch' || w.kind === 'verfuegbar' || w.kind === 'regel'));

  const runSuggest = () => {
    const { plan: next, added } = suggest(plan, ctx);
    demo.setPlan(next);
    demo.addLog(LEAD.name, `Vorschlag übernommen (${added} Dienste ergänzt)`);
    toast(added ? `${added} Dienste vorgeschlagen. Bitte prüfen.` : 'Keine weiteren Dienste möglich');
    setTab('pruefen');
  };

  return (
    <div className="page page-wide">
      <div className="page-head">
        <div>
          <p className="eyebrow">Betrieb · Einsatzplanung</p>
          <h1>
            Dienstplan KW {PLAN_WEEK} <span className="muted thin">· {fmtDate(dayDate(0))} bis {fmtDate(dayDate(6), { day: '2-digit', month: '2-digit', year: 'numeric' })}</span>
          </h1>
          <p className="page-sub">
            {COMPANY.site} · Planerin {LEAD.name} ·{' '}
            {published ? (
              <Badge tone="ok">
                Veröffentlicht {fmtTime(published.at)} von {published.by}
              </Badge>
            ) : (
              <Badge tone="warn">Entwurf, für Mitarbeiter noch nicht sichtbar</Badge>
            )}
          </p>
        </div>
        <div className="page-actions no-print">
          {!ro && <button className="btn" onClick={runSuggest} disabled={!!published}>
            <Icon name="sparkle" size={15} /> Vorschlag erstellen
          </button>}
          {!ro && (
            <button
              className="btn"
              onClick={() => {
                demo.resetPlan();
                setOpen(null);
                setTab('pruefen');
                toast('Plan auf Ausgangsstand zurückgesetzt. Übrige Demo bleibt unverändert.');
              }}
            >
              <Icon name="undo" size={15} /> Plan zurücksetzen
            </button>
          )}
          <button className="btn" onClick={printPage}>
            <Icon name="print" size={15} /> Aushang drucken
          </button>
          {ro ? <Badge tone="neutral">Nur lesen</Badge> : <button className="btn btn-primary" onClick={() => setConfirm(true)} disabled={!!published}>
            <Icon name="send" size={15} /> Veröffentlichen
          </button>}
        </div>
      </div>

      <div className="roster-layout">
        <div className="roster-scroll">
          <div className="print-only print-head">
            <Logo size={22} /> <b>{COMPANY.name}</b> · Dienstplan KW {PLAN_WEEK} · Stand {fmtTime(demo.now)}
          </div>
          <table className="roster">
            <thead>
              <tr>
                <th className="r-name">Mitarbeiter</th>
                {DAY_SHORT.map((d, i) => (
                  <th key={d} className={i === 6 ? 'r-sun' : ''}>
                    {d}
                    <small>{fmtDate(dayDate(i))}</small>
                  </th>
                ))}
                <th className="r-hours">Std.</th>
              </tr>
            </thead>
            {AREAS.map((a) => (
              <tbody key={a.id}>
                <tr className="r-group">
                  <td colSpan={9}>
                    <Icon name={a.id === 'lager' ? 'box' : 'truck'} size={15} /> {a.label}
                  </td>
                </tr>
                {EMPLOYEES.filter((e) => e.area === a.id).map((e) => {
                  const h = plannedHours(plan, e.id);
                  const due = expectedTypes(e).filter((t) => !validOn(findCert(demo.certs, e.id, t), dayDate(6)));
                  return (
                    <tr key={e.id}>
                      <td className="r-name">
                        <Avatar name={e.name} size={26} />
                        <span>
                          <b>{e.name}</b>
                          <small>
                            {e.job}
                            {e.quals.includes('stapler') && <span className={`qual ${hasQual(demo.certs, e, 'stapler', 6) ? '' : 'qual-due'}`} title={QUAL_LABEL.stapler}>Stapler</span>}
                            {e.quals.includes('fs_ce') && <span className={`qual ${hasQual(demo.certs, e, 'fs_ce', 6) ? '' : 'qual-due'}`} title={QUAL_LABEL.fs_ce}>CE</span>}
                            {e.quals.includes('ersthelfer') && <span className="qual qual-aid" title={QUAL_LABEL.ersthelfer}>EH</span>}
                            {due.length > 0 && <span className="qual qual-due" title={`Nachweis erneuern: ${due.map((t) => certType(t).label).join(', ')}`}>Nachweis</span>}
                            {demo.avail[e.id] && <span className="qual qual-avail" title={`Feste Verfügbarkeit: ${availText(demo.avail[e.id])}`}>{availText(demo.avail[e.id]).split(' · ')[0]}</span>}
                          </small>
                        </span>
                      </td>
                      {DAY_SHORT.map((_, d) => {
                        const k = key(e.id, d);
                        const code = plan[k];
                        const absent = isAbsent(e.id, d);
                        const wish = wishFor(e.id, d);
                        const isOpen = open === k;
                        const av = demo.avail[e.id];
                        const offDay = !!av && !av.days.includes(d);
                        return (
                          <td
                            key={d}
                            className={`r-cell ${d === 6 ? 'r-sun' : ''} ${absent ? 'r-absent' : ''} ${offDay && !absent ? 'r-off' : ''} ${highlight.includes(k) ? 'r-hl' : ''} ${cellWarn(k) ? 'r-warn' : ''}`}
                          >
                            {offDay && !absent && !code && <span className="off-label" title={`Verfügbarkeit: ${availText(av)}`}>nicht verfügbar</span>}
                            {absent ? (
                              <span className="abs-label">abwesend</span>
                            ) : (
                              <button className="cell-btn" disabled={ro} onClick={() => setOpen(isOpen ? null : k)} aria-label={`${e.name} ${DAY_SHORT[d]} bearbeiten`}>
                                {code ? (
                                  <span className={`shift-chip shift-${code}`}>
                                    {SHIFTS[code].label}
                                    <small>{shiftTime(SHIFTS[code])}</small>
                                  </span>
                                ) : (
                                  <span className="cell-empty">+</span>
                                )}
                                {wish && (
                                  <span className={`wish wish-${wish.kind}`} title={wish.kind === 'gern' ? `Wunsch: gern ${wish.shift ? SHIFTS[wish.shift].label : ''}` : 'Wunsch: kann nicht'}>
                                    {wish.kind === 'gern' ? '+' : '–'}
                                  </span>
                                )}
                                {shortNotice[k] && <span className="short-flag" title="Kurzfristig geändert">!</span>}
                              </button>
                            )}
                            {isOpen && (
                              <div className="cell-menu" role="menu">
                                {a.shifts.map((s) => (
                                  <button
                                    key={s}
                                    role="menuitem"
                                    className={code === s ? 'active' : ''}
                                    onClick={() => {
                                      demo.setShift(e.id, d, s);
                                      setOpen(null);
                                      if (published) toast(`${e.first} wird informiert (${notifyWay(e.id)})`);
                                    }}
                                  >
                                    <span className={`dot shift-${s}`} /> {SHIFTS[s].label} {shiftTime(SHIFTS[s])}
                                  </button>
                                ))}
                                <button
                                  role="menuitem"
                                  className={!code ? 'active' : ''}
                                  onClick={() => {
                                    demo.setShift(e.id, d, null);
                                    setOpen(null);
                                    if (published && code) toast(`${e.first} wird informiert (${notifyWay(e.id)})`);
                                  }}
                                >
                                  <span className="dot" /> frei
                                </button>
                              </div>
                            )}
                          </td>
                        );
                      })}
                      <td className="r-hours">
                        <span className={h > e.weeklyHours ? 'over' : h < e.weeklyHours - 4 ? 'under' : ''}>
                          {h.toLocaleString('de-DE')}
                        </span>
                        <small>von {e.weeklyHours.toLocaleString('de-DE')}</small>
                      </td>
                    </tr>
                  );
                })}
                {a.shifts.map((s) => (
                  <tr key={s} className="r-cover">
                    <td className="r-name">
                      Besetzung {SHIFTS[s].label}
                      <small>Soll / Ist</small>
                    </td>
                    {DAY_SHORT.map((_, d) => {
                      const dem = DEMAND[s][d];
                      if (!dem) return <td key={d} className={d === 6 ? 'r-sun' : ''}>–</td>;
                      const people = EMPLOYEES.filter((x) => plan[key(x.id, d)] === s);
                      const st = people.filter((x) => hasQual(demo.certs, x, 'stapler', d)).length;
                      const ok = people.length >= dem.min && (!dem.stapler || st >= dem.stapler);
                      return (
                        <td key={d} className={ok ? 'cov-ok' : 'cov-bad'}>
                          {people.length}/{dem.min}
                          {dem.stapler ? <small>Stapler {st}/{dem.stapler}</small> : null}
                        </td>
                      );
                    })}
                    <td />
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
          <p className="legend muted small">
            <span className="wish wish-gern">+</span> Wunsch „gern“ · <span className="wish wish-kann_nicht">–</span> Wunsch „kann nicht“ (ohne Grund) ·{' '}
            <b>abwesend</b> ohne Art der Abwesenheit · Sonntag: Sonntagsruhe
          </p>
        </div>

        <aside className="roster-panel no-print">
          <div className="seg seg-full">
            <button className={tab === 'pruefen' ? 'active' : ''} onClick={() => setTab('pruefen')}>
              Prüfen <span className="count">{warnings.filter((w) => !overrides[w.id]).length}</span>
            </button>
            <button className={tab === 'wuensche' ? 'active' : ''} onClick={() => setTab('wuensche')}>
              Wünsche
            </button>
            <button className={tab === 'protokoll' ? 'active' : ''} onClick={() => setTab('protokoll')}>
              Protokoll
            </button>
          </div>

          {tab === 'pruefen' && (
            <div className="warn-list">
              {warnings.length === 0 && <p className="empty-note">Keine Warnungen. Der Plan kann veröffentlicht werden.</p>}
              {warnings.map((w) => (
                <div key={w.id} className={`warn warn-${w.kind} ${overrides[w.id] ? 'overridden' : ''}`} onMouseEnter={() => setHighlight(w.cells)} onMouseLeave={() => setHighlight([])}>
                  <div className="warn-top">
                    <Badge tone={w.kind === 'recht' ? 'bad' : w.kind === 'hinweis' || w.kind === 'wunsch' ? 'info' : 'warn'}>{KIND_LABEL[w.kind]}</Badge>
                    {w.law && <span className="law">{w.law}</span>}
                  </div>
                  <b>{w.title}</b>
                  <span className="muted small">{w.detail}</span>
                  {w.kind === 'nachweis' && !ro && (
                    <a className="btn btn-sm" href="#nachweise">
                      Zu den Nachweisen
                    </a>
                  )}
                  {overrides[w.id] ? (
                    <span className="small ov-reason">
                      <Icon name="check" size={13} /> Übergangen: „{overrides[w.id]}“
                    </span>
                  ) : (
                    w.blocking && (
                      <button className="btn btn-sm" onClick={() => setOverrideFor(w)} disabled={!!published || ro}>
                        Mit Begründung übergehen
                      </button>
                    )
                  )}
                </div>
              ))}
              <p className="muted small">Gesetzliche Grenzen sperren nicht, sie warnen. Wer übergeht, nennt einen Grund; er steht im Protokoll.</p>
            </div>
          )}

          {tab === 'wuensche' && (
            <div className="warn-list">
              <p className="muted small">Eingetragen bis Frist Do 26.11. Ein Grund ist freiwillig und wird nach Veröffentlichung gelöscht. Die Teamleitung sieht ihn nicht.</p>
              {WISHES.map((w, i) => (
                <div key={i} className="wish-row">
                  <Avatar name={emp(w.emp).name} size={26} />
                  <span>
                    <b>{emp(w.emp).name}</b>
                    <small>
                      {DAY_SHORT[w.day]} {fmtDate(dayDate(w.day))} · {w.kind === 'gern' ? `gern ${w.shift ? SHIFTS[w.shift].label : 'arbeiten'}` : 'kann nicht'}
                    </small>
                  </span>
                  <span className={`wish wish-${w.kind}`}>{w.kind === 'gern' ? '+' : '–'}</span>
                </div>
              ))}
            </div>
          )}

          {tab === 'protokoll' && (
            <div className="warn-list">
              {demo.log.length === 0 && <p className="empty-note">Noch keine Einträge.</p>}
              {demo.log.map((l, i) => (
                <div key={i} className="log-row">
                  <span className="muted small">{fmtTime(l.at)}</span>
                  <span>
                    <b>{l.who}</b> {l.text}
                  </span>
                </div>
              ))}
              <p className="muted small">Das Protokoll kann niemand ändern oder löschen.</p>
            </div>
          )}
        </aside>
      </div>

      {overrideFor && (
        <OverrideSheet
          w={overrideFor}
          onClose={() => setOverrideFor(null)}
          onSave={(r) => {
            demo.override(overrideFor.id, r);
            setOverrideFor(null);
            toast('Begründung gespeichert');
          }}
        />
      )}
      {confirm && (
        <PublishSheet
          blocking={blockingOpen}
          other={warnings.filter((w) => !w.blocking).length}
          onClose={() => setConfirm(false)}
          onPublish={() => {
            demo.publish();
            setConfirm(false);
            toast(`Dienstplan KW ${PLAN_WEEK} veröffentlicht`);
          }}
        />
      )}
    </div>
  );
}

function notifyWay(empId: string): string {
  const m = emp(empId).mode;
  if (m === 'app') return 'Mitteilung in der App';
  if (m === 'terminal' || m === 'papier') return 'Hinweis bei der nächsten Anmeldung am Terminal';
  return 'über die Vorgesetzte';
}

function OverrideSheet({ w, onClose, onSave }: { w: RosterWarning; onClose: () => void; onSave: (r: string) => void }) {
  const [reason, setReason] = useState('');
  const presets = ['Notfall: Krankheitsvertretung, Person hat zugestimmt', 'Tarifvertrag erlaubt Verkürzung der Ruhezeit (§ 7 ArbZG)'];
  return (
    <Sheet title="Warnung mit Begründung übergehen" onClose={onClose}>
      <p>
        <b>{w.title}</b>
        <br />
        <span className="muted small">
          {w.detail} {w.law}
        </span>
      </p>
      <div className="choice-list">
        {presets.map((p) => (
          <button key={p} className={`choice ${reason === p ? 'active' : ''}`} onClick={() => setReason(p)}>
            {p}
          </button>
        ))}
      </div>
      <label className="field">
        <span>Begründung</span>
        <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Warum ist die Ausnahme zulässig?" />
      </label>
      <p className="muted small">Die Begründung steht dauerhaft im Protokoll und ist für Datenschutz und Betriebsrat einsehbar. Besser: Schicht im Plan ändern.</p>
      <button className="btn btn-primary btn-block" disabled={reason.trim().length < 10} onClick={() => onSave(reason.trim())}>
        Speichern
      </button>
    </Sheet>
  );
}

function PublishSheet({ blocking, other, onClose, onPublish }: { blocking: RosterWarning[]; other: number; onClose: () => void; onPublish: () => void }) {
  const counts = { app: 0, terminal: 0, other: 0 };
  EMPLOYEES.forEach((e) => {
    if (e.mode === 'app') counts.app++;
    else if (e.mode === 'terminal' || e.mode === 'papier') counts.terminal++;
    else counts.other++;
  });
  return (
    <Sheet title={`Dienstplan KW ${PLAN_WEEK} veröffentlichen`} onClose={onClose}>
      {blocking.length > 0 ? (
        <div className="notice notice-bad">
          <Icon name="alert" size={18} />
          <span>
            {blocking.length} gesetzliche {blocking.length === 1 ? 'Warnung ist' : 'Warnungen sind'} offen. Bitte im Plan lösen oder mit Begründung übergehen.
          </span>
        </div>
      ) : (
        <p>Der Plan wird für alle Mitarbeiter sichtbar. Spätere Änderungen werden als kurzfristig markiert und der Person mitgeteilt.</p>
      )}
      {other > 0 && <p className="muted small">{other} Hinweise zu Besetzung, Wünschen oder Stunden bleiben bestehen.</p>}
      <ul className="notify-list">
        <li>
          <Icon name="phone" size={16} /> {counts.app} Personen per App-Mitteilung
        </li>
        <li>
          <Icon name="tablet" size={16} /> {counts.terminal} Personen bei der nächsten Anmeldung am Terminal
        </li>
        <li>
          <Icon name="users" size={16} /> {counts.other} Personen über die Vorgesetzte und den Aushang
        </li>
      </ul>
      <button className="btn btn-primary btn-block" disabled={blocking.length > 0} onClick={onPublish}>
        <Icon name="send" size={16} /> Jetzt veröffentlichen
      </button>
    </Sheet>
  );
}
