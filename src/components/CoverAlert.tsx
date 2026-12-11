// Proactive staffing alert for today's shifts on the overview, with a voluntary
// cover request and a preview of how the alert reaches the team lead by phone or mail.
// The prototype sends nothing; in Phase 1 this runs on the server.

import { useState } from 'react';
import { COMPANY, CURRENT_WEEK, DEMAND, EMPLOYEES, Employee, LEAD, SHIFTS, ShiftCode, TODAY, TODAY_CALLOFF, emp, fmtTime, shiftTime } from '../data';
import { areaShift, availText, isAvailable, restHours } from '../roster';
import { useDemo } from '../store';
import { hasQual } from '../certs';
import { Avatar, Badge, Icon, Sheet, toast } from './ui';
import { PlanMark } from './brand';

/** Stand-in for the team lead when she is away (every alert has a substitute role). */
const DEPUTY = 'Florian Brandl (Vorarbeiter Lager)';

interface Gap {
  code: ShiftCode;
  min: number;
  have: Employee[];
  stapler?: { need: number; have: number };
  reasons: string[];
}

function useGaps(): Gap[] {
  const demo = useDemo();
  const nowMin = demo.now.getHours() * 60 + demo.now.getMinutes();
  const out: Gap[] = [];
  for (const code of Object.keys(DEMAND) as ShiftCode[]) {
    const dem = DEMAND[code][0];
    if (!dem) continue;
    const planned = EMPLOYEES.filter((e) => demo.today[e.id] === code);
    const late = planned.filter((e) => !demo.punches[e.id]?.length && nowMin > SHIFTS[code].start * 60 + 5);
    const have = planned.filter((e) => !late.includes(e));
    const st = dem.stapler ? have.filter((e) => hasQual(demo.certs, e, 'stapler', TODAY)).length : 0;
    const short = have.length < dem.min || (dem.stapler ? st < dem.stapler : false);
    const reasons: string[] = [];
    if (CURRENT_WEEK[TODAY_CALLOFF.emp]?.[0] === code && demo.today[TODAY_CALLOFF.emp] === 'abw')
      reasons.push(`${emp(TODAY_CALLOFF.emp).name} hat sich um ${TODAY_CALLOFF.at} Uhr für heute abgemeldet (${TODAY_CALLOFF.via}). Ein Grund wird nicht angezeigt.`);
    late.forEach((e) => reasons.push(`${e.name}: noch nicht gestempelt, Dienstbeginn ${shiftTime(SHIFTS[code]).slice(0, 5)} Uhr.`));
    const filled = demo.cover?.shift === code && demo.cover.filledBy;
    if (short || filled) out.push({ code, min: dem.min, have, stapler: dem.stapler ? { need: dem.stapler, have: st } : undefined, reasons });
  }
  return out;
}

function gapTitle(g: Gap): string {
  const parts = [`${g.have.length} von ${g.min} Personen`];
  if (g.stapler) parts.push(`Staplerschein ${g.stapler.have} von ${g.stapler.need}`);
  return `${areaShift(g.code)} heute ${shiftTime(SHIFTS[g.code])}: ${parts.join(', ')}`;
}

export default function CoverAlert() {
  const demo = useDemo();
  const gaps = useGaps();
  const [ask, setAsk] = useState<ShiftCode | null>(null);
  const [preview, setPreview] = useState<Gap | null>(null);
  if (!gaps.length) return null;

  return (
    <>
      {gaps.map((g) => {
        const c = demo.cover?.shift === g.code ? demo.cover : null;
        const short = g.have.length < g.min || (g.stapler && g.stapler.have < g.stapler.need);
        if (c?.filledBy && !short)
          return (
            <div key={g.code} className="cover-alert cover-ok">
              <Icon name="check" size={18} />
              <span>
                <b>{areaShift(g.code)} heute ist wieder besetzt</b>
                <small>
                  {emp(c.filledBy).name} hat freiwillig zugesagt und steht jetzt im Plan ({g.have.length} von {g.min}
                  {g.stapler && `, Staplerschein ${g.stapler.have} von ${g.stapler.need}`}).
                </small>
              </span>
            </div>
          );
        const open = c ? c.asked.filter((id) => !c.answers[id]) : [];
        return (
          <div key={g.code} className="cover-alert" role="alert">
            <Icon name="alert" size={18} />
            <span>
              <b>{gapTitle(g)}</b>
              {g.reasons.map((r) => (
                <small key={r}>{r}</small>
              ))}
              {c && (
                <small className="cover-status">
                  Anfrage um {fmtTime(c.at)} an {c.asked.map((id) => emp(id).first).join(', ')} · {open.length ? `${open.length} Antwort${open.length > 1 ? 'en' : ''} offen` : 'alle haben geantwortet'}
                  {Object.entries(c.answers).map(([id, a]) => ` · ${emp(id).first} ${a}`)}
                </small>
              )}
            </span>
            <span className="cover-actions">
              <button className="btn btn-sm" onClick={() => setPreview(g)}>
                <Icon name="bell" size={14} /> So kommt die Meldung an
              </button>
              <button className="btn btn-sm btn-primary" onClick={() => setAsk(g.code)}>
                {c ? 'Anfrage ansehen' : 'Ersatz anfragen'}
              </button>
            </span>
          </div>
        );
      })}
      {ask && <CoverSheet code={ask} onClose={() => setAsk(null)} />}
      {preview && <NotifySheet gap={preview} onClose={() => setPreview(null)} />}
    </>
  );
}

const CHANNEL: Record<Employee['mode'], string> = {
  app: 'App-Mitteilung',
  terminal: 'Hinweis am Terminal (nur vor Ort)',
  papier: 'persönlich durch Teamleitung',
  vorgesetzt: 'persönlich durch Teamleitung',
};

function candidates(demo: ReturnType<typeof useDemo>, code: ShiftCode) {
  const s = SHIFTS[code];
  return EMPLOYEES.filter((e) => e.area === s.area && demo.today[e.id] !== code).map((e) => {
    const t = demo.today[e.id];
    const tomorrow = CURRENT_WEEK[e.id]?.[1];
    const week = (CURRENT_WEEK[e.id] ?? []).reduce((h, c, i) => h + (i > 0 && c && c !== 'abw' ? SHIFTS[c].paidHours : 0), 0);
    let block = '';
    if (t === 'abw') block = 'heute abwesend';
    else if (t) block = `heute schon ${SHIFTS[t].label} eingeplant`;
    else if (!isAvailable({ avail: demo.avail, rules: demo.rules, certs: demo.certs }, e.id, 0, code)) block = `außerhalb der Verfügbarkeit (${availText(demo.avail[e.id])})`;
    else if (tomorrow && tomorrow !== 'abw' && restHours(code, tomorrow) < 11) block = `Ruhezeit bis morgen ${SHIFTS[tomorrow].label} nur ${restHours(code, tomorrow)} Std.`;
    const over = week + s.paidHours > e.weeklyHours;
    return { e, block, over, hours: week + s.paidHours };
  });
}

function CoverSheet({ code, onClose }: { code: ShiftCode; onClose: () => void }) {
  const demo = useDemo();
  const list = candidates(demo, code);
  const c = demo.cover?.shift === code ? demo.cover : null;
  const ok = list.filter((x) => !x.block);
  const [sel, setSel] = useState<string[]>(() => ok.map((x) => x.e.id));
  const needStapler = !!DEMAND[code][0]?.stapler;

  return (
    <Sheet title={`Ersatz anfragen: ${areaShift(code)} heute ${shiftTime(SHIFTS[code])}`} onClose={onClose} wide>
      {!c && (
        <p className="small muted">
          Vorgeschlagen werden Kolleginnen und Kollegen, die heute frei sind, die Ruhezeit einhalten und in ihrer Verfügbarkeit liegen. Die Anfrage ist freiwillig, eine Absage braucht keinen Grund.
          Wer zuerst zusagt, bekommt die Schicht. Anfragen gehen nur an Personen, die Einspring-Anfragen zugestimmt haben.
        </p>
      )}
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              {!c && <th />}
              <th>Mitarbeiter</th>
              <th>Qualifikation</th>
              <th>Woche danach</th>
              <th>{c ? 'Antwort' : 'Erreichbar über'}</th>
            </tr>
          </thead>
          <tbody>
            {list.map(({ e, block, over, hours }) => {
              const asked = c?.asked.includes(e.id);
              return (
                <tr key={e.id} className={block ? 'row-muted' : ''}>
                  {!c && (
                    <td>
                      <input
                        type="checkbox"
                        disabled={!!block}
                        checked={sel.includes(e.id)}
                        onChange={() => setSel(sel.includes(e.id) ? sel.filter((x) => x !== e.id) : [...sel, e.id])}
                        aria-label={`${e.name} anfragen`}
                      />
                    </td>
                  )}
                  <td>
                    <span className="cell-person">
                      <Avatar name={e.name} size={24} />
                      <span>
                        {e.name}
                        {block && <small className="block muted">{block}</small>}
                      </span>
                    </span>
                  </td>
                  <td>
                    {e.quals.includes('stapler') ? <Badge tone={needStapler ? 'ok' : 'neutral'}>Stapler</Badge> : needStapler ? <span className="muted small">ohne Staplerschein</span> : null}{' '}
                    {e.quals.includes('ersthelfer') && <Badge tone="neutral">Ersthelfer</Badge>}
                  </td>
                  <td className="small">
                    {block ? '–' : `${hours.toLocaleString('de-DE')} von ${e.weeklyHours.toLocaleString('de-DE')} Std.`}
                    {!block && over && <small className="block warn-text">über Soll, Mehrarbeit</small>}
                  </td>
                  <td className="small">
                    {c ? (
                      asked ? (
                        c.answers[e.id] ? (
                          <Badge tone={c.answers[e.id] === 'zugesagt' ? 'ok' : 'neutral'}>{c.answers[e.id]}</Badge>
                        ) : c.filledBy ? (
                          <span className="muted">nicht mehr nötig</span>
                        ) : (
                          <span className="answer-cell">
                            <span className="muted">wartet ({CHANNEL[e.mode]})</span>
                            <button
                              className="btn btn-sm"
                              onClick={() => {
                                demo.answerCover(e.id, true);
                                toast(`${e.first} hat zugesagt und steht jetzt im Plan`);
                              }}
                            >
                              Zusage simulieren
                            </button>
                          </span>
                        )
                      ) : (
                        <span className="muted">nicht angefragt</span>
                      )
                    ) : (
                      <span className="muted">{CHANNEL[e.mode]}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {c ? (
        <p className="small muted">
          Die Antwort kommt auch über die Mitarbeiter-App: unter Geräte › Mitarbeiter-App als {c.asked.map((id) => emp(id).first).join(' oder ')} „Zusagen“ tippen.
        </p>
      ) : (
        <div className="sheet-actions">
          <button className="btn" onClick={onClose}>
            Abbrechen
          </button>
          <button
            className="btn btn-primary"
            disabled={!sel.length}
            onClick={() => {
              demo.requestCover(code, sel);
              toast(`Anfrage an ${sel.length} Person${sel.length > 1 ? 'en' : ''} gesendet`);
            }}
          >
            <Icon name="send" size={15} /> Anfrage senden ({sel.length})
          </button>
        </div>
      )}
    </Sheet>
  );
}

function NotifySheet({ gap, onClose }: { gap: Gap; onClose: () => void }) {
  const { now } = useDemo();
  const title = `${areaShift(gap.code)} heute unterbesetzt`;
  const line = gapTitle(gap).replace(/^.*?: /, '');
  return (
    <Sheet title="So kommt die Meldung an" onClose={onClose} wide>
      <p className="small muted">
        Vorschau, im Prototyp wird nichts verschickt. Empfänger ist die zuständige Teamleitung ({LEAD.name}), bei Abwesenheit die Vertretung ({DEPUTY}). Kanäle stellt jede Person selbst ein, außerhalb der Arbeitszeit nur mit Zustimmung.
      </p>
      <div className="notify-grid">
        <div className="lock-screen">
          <span className="lock-time">{fmtTime(now)}</span>
          <div className="push">
            <span className="push-app">
              <PlanMark size={15} tile /> Parto Plan · jetzt
            </span>
            <b>{title}</b>
            <span>{line}. Tippen, um Ersatz anzufragen.</span>
          </div>
        </div>
        <div className="mail-mock">
          <dl>
            <dt>Von</dt>
            <dd>Parto Plan (Benachrichtigung)</dd>
            <dt>An</dt>
            <dd>{LEAD.name}</dd>
            <dt>Betreff</dt>
            <dd>
              <b>{title}</b>
            </dd>
          </dl>
          <div className="mail-body">
            <p>Guten Morgen {LEAD.first},</p>
            <p>
              in der Schicht {areaShift(gap.code)} heute {shiftTime(SHIFTS[gap.code])} sind {gap.have.length} von {gap.min} Personen eingeplant
              {gap.stapler && `, davon ${gap.stapler.have} von ${gap.stapler.need} mit Staplerschein`}.
            </p>
            {gap.reasons.length > 0 && <p className="muted">{gap.reasons[0].replace(/ Ein Grund wird nicht angezeigt\.$/, '')}</p>}
            <span className="btn btn-primary btn-sm">In Parto Plan öffnen</span>
            <p className="muted small">
              {COMPANY.name} · Diese Meldung geht an die Teamleitung und bei Abwesenheit an die Vertretung. Einstellungen unter Profil › Benachrichtigungen.
            </p>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
