import { useMemo, useState } from 'react';
import { COMPANY, EMPLOYEES, Employee, TODAY, emp, fmtTime } from '../data';
import {
  CERT_GROUPS,
  CERT_TYPES,
  Cert,
  CertStatus,
  CertTypeId,
  addMonths,
  canSee,
  certStatus,
  certType,
  daysUntil,
  expectedTypes,
  findCert,
  fmtIso,
  isoDate,
  parseIso,
  reminderWay,
  statusLabel,
  statusTone,
} from '../certs';
import { useDemo } from '../store';
import { useRole } from '../role';
import { Avatar, Badge, Icon, Logo, PageHead, Sheet, printPage, toast } from '../components/ui';

type Tab = 'matrix' | 'faellig' | 'typen';
interface Sel {
  emp: string;
  type: CertTypeId;
}
interface DueItem extends Sel {
  cert?: Cert;
  status: CertStatus;
}

export default function Nachweise() {
  const demo = useDemo();
  const { role } = useRole();
  const types = CERT_TYPES.filter((t) => canSee(role.id, t.id));
  const canEdit = role.id === 'teamleitung' || role.id === 'personal';
  const [tab, setTab] = useState<Tab>(types.length ? 'matrix' : 'typen');
  const [group, setGroup] = useState<string>('alle');
  const shownTypes = types.filter((t) => group === 'alle' || t.group === group);
  const people = EMPLOYEES.filter((e) => shownTypes.some((t) => findCert(demo.certs, e.id, t.id) || expectedTypes(e).includes(t.id)));
  const [sel, setSel] = useState<Sel | null>({ emp: 'mehmet', type: 'fs_kontrolle' });
  const [renew, setRenew] = useState<Sel | null>(null);

  const due: DueItem[] = useMemo(() => {
    const out: DueItem[] = [];
    for (const e of EMPLOYEES)
      for (const t of types) {
        const cert = findCert(demo.certs, e.id, t.id);
        if (!cert && !expectedTypes(e).includes(t.id)) continue;
        const status = certStatus(cert, TODAY);
        if (status !== 'ok') out.push({ emp: e.id, type: t.id, cert, status });
      }
    return out.sort((a, b) => (a.cert?.until ?? '0').localeCompare(b.cert?.until ?? '0'));
  }, [demo.certs, types]);
  const expired = due.filter((d) => d.status === 'abgelaufen' || d.status === 'fehlt').length;
  const soon = due.filter((d) => d.status === 'bald').length;

  const selVisible = sel && types.some((t) => t.id === sel.type) ? sel : null;

  return (
    <div className="page page-wide">
      <PageHead
        eyebrow="Stammdaten"
        title="Nachweise und Qualifikationen"
        sub={
          types.length ? (
            <>
              Stand Mo 30.11.2026 ·{' '}
              <Badge tone={expired ? 'bad' : 'ok'}>
                {expired} abgelaufen oder fällig
              </Badge>
              <Badge tone={soon ? 'warn' : 'ok'}>{soon} laufen bald ab</Badge>
            </>
          ) : (
            'Nachweistypen, Fristen und Zugriffsrechte'
          )
        }
        actions={
          types.length ? (
            <>
              <button className="btn" onClick={printPage}>
                <Icon name="print" size={15} /> Liste drucken
              </button>
              {canEdit && (
                <button className="btn btn-primary" onClick={() => setTab('faellig')}>
                  <Icon name="bell" size={15} /> Erinnerungen ({due.length})
                </button>
              )}
            </>
          ) : (
            <button className="btn" onClick={() => toast('Nachweistyp anlegen: Name, Gültigkeit, Erinnerung, Rechte (Demo)')}>
              Nachweistyp anlegen
            </button>
          )
        }
      />

      <div className="seg no-print cert-tabs">
        {types.length > 0 && (
          <button className={tab === 'matrix' ? 'active' : ''} onClick={() => setTab('matrix')}>
            Übersicht
          </button>
        )}
        {types.length > 0 && (
          <button className={tab === 'faellig' ? 'active' : ''} onClick={() => setTab('faellig')}>
            Fällig und Erinnerungen <span className="count">{due.length}</span>
          </button>
        )}
        <button className={tab === 'typen' ? 'active' : ''} onClick={() => setTab('typen')}>
          Nachweistypen
        </button>
      </div>

      {tab === 'matrix' && (
        <div className="split split-wide">
          <section className="box flush">
            <div className="box-toolbar">
              <div className="seg">
                {['alle', ...CERT_GROUPS.filter((g) => types.some((t) => t.group === g))].map((g) => (
                  <button key={g} className={group === g ? 'active' : ''} onClick={() => setGroup(g)}>
                    {g === 'alle' ? 'Alle' : g}
                  </button>
                ))}
              </div>
              <span className="cert-legend small">
                <span className="cm cm-ok">gültig</span>
                <span className="cm cm-bald">läuft bald ab</span>
                <span className="cm cm-abgelaufen">abgelaufen / fällig</span>
                <span className="cm cm-fehlt">nicht hinterlegt</span>
              </span>
            </div>
            <div className="print-only print-head">
              <Logo size={22} /> <b>{COMPANY.name}</b> · Nachweise und Qualifikationen · Stand {fmtTime(demo.now)}
            </div>
            <div className="table-wrap">
              <table className="table cert-matrix">
                <thead>
                  <tr>
                    <th>Mitarbeiter</th>
                    {shownTypes.map((t) => (
                      <th key={t.id} title={t.label}>
                        {t.short}
                        <small>{t.validity.split(' (')[0].split(',')[0]}</small>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {people.map((e) => (
                    <tr key={e.id}>
                      <td>
                        <span className="cell-person">
                          <Avatar name={e.name} size={22} />
                          <span>
                            <b>{e.name}</b>
                            <small className="muted"> · {e.job}</small>
                          </span>
                        </span>
                      </td>
                      {shownTypes.map((t) => {
                        const c = findCert(demo.certs, e.id, t.id);
                        const expected = expectedTypes(e).includes(t.id);
                        if (!c && !expected) return <td key={t.id} className="cm-na" />;
                        const st = certStatus(c);
                        const active = selVisible?.emp === e.id && selVisible.type === t.id;
                        return (
                          <td key={t.id} className="cm-td">
                            <button className={`cm cm-${st} ${active ? 'active' : ''}`} onClick={() => setSel({ emp: e.id, type: t.id })} title={`${e.name}: ${t.label} · ${statusLabel(st, t.id)}`}>
                              {c ? (c.until ? fmtIso(c.until, true) : 'unbefr.') : 'fehlt'}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="box-note">
              Datum = gültig bis bzw. nächste Kontrolle. Gespeichert werden nur Art, Klassen, Ablaufdatum und wer das Original wann gesehen hat. Keine Kopien, keine Führerscheinnummer.
            </p>
          </section>
          {selVisible ? <Detail sel={selVisible} canEdit={canEdit} onRenew={() => setRenew(selVisible)} /> : <aside className="box detail muted small">Einen Nachweis in der Übersicht anklicken.</aside>}
        </div>
      )}

      {tab === 'faellig' && <DueList items={due} canEdit={canEdit} onRenew={setRenew} />}
      {tab === 'typen' && <TypeTable />}

      {renew && <RenewSheet sel={renew} onClose={() => setRenew(null)} />}
    </div>
  );
}

function Detail({ sel, canEdit, onRenew }: { sel: Sel; canEdit: boolean; onRenew: () => void }) {
  const demo = useDemo();
  const { role } = useRole();
  const e = emp(sel.emp);
  const t = certType(sel.type);
  const c = findCert(demo.certs, sel.emp, sel.type);
  const st = certStatus(c);
  const days = c?.until ? daysUntil(c.until) : null;
  return (
    <aside className="box detail">
      <div className="detail-head">
        <Avatar name={e.name} size={40} />
        <div>
          <h2>{e.name}</h2>
          <span className="muted small">
            {e.job} · {t.group}
          </span>
        </div>
      </div>
      <div>
        <b>{t.label}</b>
        <br />
        <Badge tone={statusTone(st)}>{statusLabel(st, t.id)}</Badge>
        {days !== null && (
          <span className="muted small">
            {days >= 0 ? `noch ${days} Tage` : `seit ${-days} Tagen`}
          </span>
        )}
      </div>
      <dl className="kv">
        {c?.classes && (
          <>
            <dt>Klassen</dt>
            <dd>{c.classes}</dd>
          </>
        )}
        <dt>{t.isCheck ? 'Nächste Kontrolle' : 'Gültig bis'}</dt>
        <dd>{c ? fmtIso(c.until) : 'nicht hinterlegt'}</dd>
        <dt>{t.isCheck ? 'Letzte Kontrolle' : 'Original gesehen'}</dt>
        <dd>{c ? `${fmtIso(c.seen)} · ${c.seenBy}` : '–'}</dd>
        <dt>Nachweis durch</dt>
        <dd>{t.proof}</dd>
        <dt>Erinnerung</dt>
        <dd>
          {t.remindDays ? `${t.remindDays} Tage vorher an ${e.first} (${reminderWay(e)}) und Teamleitung` : 'keine, unbefristet'}
          {c?.reminded && <small className="muted"> · zuletzt {fmtIso(c.reminded)}</small>}
        </dd>
        <dt>Pflicht für</dt>
        <dd>{t.requiredFor}</dd>
      </dl>
      {canEdit && (
        <div className="detail-actions">
          <button className="btn btn-sm btn-primary" onClick={onRenew}>
            {t.isCheck ? 'Kontrolle bestätigen' : c ? 'Verlängerung erfassen' : 'Nachweis erfassen'}
          </button>
          {t.remindDays > 0 && st !== 'ok' && (
            <button
              className="btn btn-sm"
              onClick={() => {
                demo.remindCerts([sel], role.person);
                toast(`Erinnerung an ${e.first}: ${reminderWay(e)}`);
              }}
            >
              Erinnern
            </button>
          )}
        </div>
      )}
      <div className="locked">
        <Icon name="shield" size={16} />
        <span>
          <b>Zweck: {t.purpose}</b>
          <small>
            Sichtbar für: {t.visibleTo.map(roleLabel).join(', ')} und {e.first} selbst. Löschung: {t.deletion}. Jede Änderung wird protokolliert.
          </small>
        </span>
      </div>
    </aside>
  );
}

function DueList({ items, canEdit, onRenew }: { items: DueItem[]; canEdit: boolean; onRenew: (s: Sel) => void }) {
  const demo = useDemo();
  const { role } = useRole();
  const remindable = items.filter((i) => certType(i.type).remindDays > 0 && i.cert);
  const [picked, setPicked] = useState<string[]>(() => remindable.filter((i) => !i.cert?.reminded || i.status === 'abgelaufen').map((i) => `${i.emp}:${i.type}`));
  const id = (i: Sel) => `${i.emp}:${i.type}`;
  const send = () => {
    const list = remindable.filter((i) => picked.includes(id(i)));
    demo.remindCerts(list.map(({ emp, type }) => ({ emp, type })), role.person);
    setPicked([]);
    toast(`${list.length} Erinnerungen vorbereitet. Im Prototyp wird nichts verschickt.`);
  };
  return (
    <section className="box flush">
      <div className="box-toolbar">
        <span className="small">
          Fällig innerhalb der Erinnerungsfrist oder abgelaufen, sortiert nach Datum. Erinnert wird die Person auf ihrem Weg (App, Terminal oder über die Teamleitung) und die Teamleitung.
        </span>
        {canEdit && (
          <button className="btn btn-sm btn-primary" disabled={!picked.length} onClick={send}>
            <Icon name="bell" size={14} /> Erinnerung senden ({picked.length})
          </button>
        )}
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              {canEdit && <th className="chk" />}
              <th>Mitarbeiter</th>
              <th>Nachweis</th>
              <th>Gültig bis</th>
              <th>Status</th>
              <th>Erinnerung an</th>
              <th>Zuletzt erinnert</th>
              {canEdit && <th />}
            </tr>
          </thead>
          <tbody>
            {items.map((i) => {
              const e = emp(i.emp);
              const t = certType(i.type);
              const d = i.cert?.until ? daysUntil(i.cert.until) : null;
              const can = remindable.includes(i);
              return (
                <tr key={id(i)}>
                  {canEdit && (
                    <td className="chk">
                      {can && (
                        <input
                          type="checkbox"
                          aria-label={`${e.name} erinnern`}
                          checked={picked.includes(id(i))}
                          onChange={() => setPicked(picked.includes(id(i)) ? picked.filter((x) => x !== id(i)) : [...picked, id(i)])}
                        />
                      )}
                    </td>
                  )}
                  <td>
                    <span className="cell-person">
                      <Avatar name={e.name} size={22} />
                      <b>{e.name}</b>
                    </span>
                  </td>
                  <td>{t.label}</td>
                  <td className="num">{i.cert ? fmtIso(i.cert.until) : '–'}</td>
                  <td>
                    <Badge tone={statusTone(i.status)}>{statusLabel(i.status, t.id)}</Badge>
                    {d !== null && <span className="muted small">{d >= 0 ? `in ${d} Tagen` : `seit ${-d} Tagen`}</span>}
                  </td>
                  <td className="muted">{reminderWay(e)} · Teamleitung</td>
                  <td className="muted">{i.cert?.reminded ? fmtIso(i.cert.reminded) : '–'}</td>
                  {canEdit && (
                    <td>
                      <button className="btn btn-sm" onClick={() => onRenew({ emp: i.emp, type: i.type })}>
                        {t.isCheck ? 'Bestätigen' : 'Erfassen'}
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
            {!items.length && (
              <tr>
                <td colSpan={8} className="muted">
                  Alles gültig. Keine Erinnerungen offen.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="box-note">
        Ohne eigenes Handy: Die Erinnerung erscheint bei der nächsten Anmeldung am Terminal oder geht als Liste an die Teamleitung (Aushang, persönliches Gespräch). Die Person bestätigt am Terminal oder per Unterschrift.
      </p>
    </section>
  );
}

function TypeTable() {
  return (
    <>
      <section className="box flush">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Nachweis</th>
                <th>Gültigkeit</th>
                <th>Erinnerung</th>
                <th>Pflicht für</th>
                <th>Nachweis durch</th>
                <th>Sichtbar für</th>
                <th>Löschung</th>
                <th>Grundlage</th>
              </tr>
            </thead>
            <tbody>
              {CERT_GROUPS.map((g) => (
                <TypeGroup key={g} group={g} />
              ))}
            </tbody>
          </table>
        </div>
        <p className="box-note">Nachweistypen legt der Administrator unter Einrichtung an; Fristen und Rechte sind Vorschläge und werden vor dem Einsatz rechtlich geprüft und mit dem Betriebsrat abgestimmt.</p>
      </section>
      <div className="locked cert-never">
        <Icon name="shield" size={16} />
        <span>
          <b>Wird nicht gespeichert</b>
          <small>
            Kopien oder Fotos von Führerschein und Bescheinigungen, Führerscheinnummer, Punkte im Fahreignungsregister, ärztliche Befunde und Diagnosen. Bei arbeitsmedizinischer Vorsorge höchstens Teilnahme und nächster Termin.
          </small>
        </span>
      </div>
    </>
  );
}

function TypeGroup({ group }: { group: string }) {
  const list = CERT_TYPES.filter((t) => t.group === group);
  return (
    <>
      <tr className="tbl-group">
        <td colSpan={8}>{group}</td>
      </tr>
      {list.map((t) => (
        <tr key={t.id}>
          <td>
            <b>{t.label}</b>
          </td>
          <td>{t.validity}</td>
          <td>{t.remindDays ? `${t.remindDays} Tage vorher` : '–'}</td>
          <td>{t.requiredFor}</td>
          <td className="muted">{t.proof}</td>
          <td>{t.visibleTo.map(roleLabel).join(', ')}</td>
          <td>{t.deletion}</td>
          <td className="muted">{t.law}</td>
        </tr>
      ))}
    </>
  );
}

function roleLabel(id: string): string {
  return { teamleitung: 'Teamleitung', personal: 'Personal', disposition: 'Disposition', admin: 'Administrator', mitarbeiter: 'Mitarbeiter' }[id] ?? id;
}

function RenewSheet({ sel, onClose }: { sel: Sel; onClose: () => void }) {
  const demo = useDemo();
  const { role } = useRole();
  const e: Employee = emp(sel.emp);
  const t = certType(sel.type);
  const c = findCert(demo.certs, sel.emp, sel.type);
  const base = c?.until && parseIso(c.until) > TODAY ? parseIso(c.until) : TODAY;
  const [until, setUntil] = useState(t.months ? isoDate(addMonths(t.isCheck ? TODAY : base, t.months)) : '');
  const [classes, setClasses] = useState(c?.classes ?? '');
  const [seen, setSeen] = useState(false);
  const save = () => {
    demo.renewCert(sel.emp, sel.type, until || null, role.person, sel.type === 'fs_ce' ? classes : undefined);
    toast(t.isCheck ? `Kontrolle bestätigt. Nächste am ${fmtIso(until)}.` : `Gespeichert: gültig bis ${fmtIso(until || null)}`);
    onClose();
  };
  return (
    <Sheet title={t.isCheck ? `${t.label} bestätigen` : `${t.label} erfassen`} onClose={onClose}>
      <p>
        <b>{e.name}</b> · {e.job}
        <br />
        <span className="muted small">
          {c ? `Bisher ${t.isCheck ? 'fällig am' : 'gültig bis'} ${fmtIso(c.until)}, gesehen ${fmtIso(c.seen)} von ${c.seenBy}` : 'Noch nicht hinterlegt'}
        </span>
      </p>
      {sel.type === 'fs_ce' && (
        <label className="field">
          <span>Fahrerlaubnisklassen</span>
          <input value={classes} onChange={(ev) => setClasses(ev.target.value)} />
        </label>
      )}
      {t.months !== null && (
        <label className="field">
          <span>{t.isCheck ? 'Nächste Kontrolle' : 'Gültig bis (laut Original)'}</span>
          <input type="date" value={until} onChange={(ev) => setUntil(ev.target.value)} />
        </label>
      )}
      <label className="check-row">
        <input type="checkbox" checked={seen} onChange={(ev) => setSeen(ev.target.checked)} />
        <span>
          {t.isCheck ? 'Original-Führerschein heute gesehen, Klassen und Gültigkeit stimmen.' : 'Original heute gesehen.'} Es wird keine Kopie gespeichert.
        </span>
      </label>
      <p className="muted small">
        Gespeichert werden Datum, {role.person} als prüfende Person und {t.months !== null ? 'das neue Ablaufdatum' : 'der Nachweis'}. Die Kontrolle kann auch am Terminal im Vorgesetzten-Modus bestätigt werden.
      </p>
      <div className="sheet-actions">
        <button className="btn" onClick={onClose}>
          Abbrechen
        </button>
        <button className="btn btn-primary" disabled={!seen || (t.months !== null && !until)} onClick={save}>
          {t.isCheck ? 'Kontrolle bestätigen' : 'Speichern'}
        </button>
      </div>
    </Sheet>
  );
}
