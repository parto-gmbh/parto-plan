// Certificates and qualifications ("Nachweise und Qualifikationen").
// One general model for every kind of proof with an expiry date: driving licence,
// forklift permit, first aid, safety briefings. All data is fictional.
//
// Data protection: only what planning and occupational safety need is stored
// (type, classes, valid until, when and by whom the original was seen).
// No copies of documents, no licence numbers, no medical findings.

import type { RoleId } from './role';
import { EMPLOYEES, Employee, Qualification, ShiftCode, TODAY, dayDate } from './data';

export type CertTypeId = 'fs_ce' | 'fs_kontrolle' | 'bkf' | 'stapler' | 'ffz_unterweisung' | 'ersthelfer' | 'unterweisung';
export type CertGroup = 'Fahrerlaubnis' | 'Flurförderzeuge' | 'Erste Hilfe' | 'Arbeitsschutz';

export interface CertType {
  id: CertTypeId;
  label: string;
  /** Column header in the matrix. */
  short: string;
  group: CertGroup;
  /** Renewal interval in months; null = valid without end date. */
  months: number | null;
  validity: string;
  /** Reminder this many days before expiry. */
  remindDays: number;
  /** "fällig" (a check is due) instead of "abgelaufen" (a document expired). */
  isCheck?: boolean;
  requiredFor: string;
  proof: string;
  purpose: string;
  law: string;
  deletion: string;
  visibleTo: RoleId[];
}

const PLANNERS: RoleId[] = ['teamleitung', 'personal'];
const DRIVING: RoleId[] = ['teamleitung', 'personal', 'disposition'];

export const CERT_TYPES: CertType[] = [
  {
    id: 'fs_ce',
    label: 'Fahrerlaubnis Klasse CE',
    short: 'Führerschein',
    group: 'Fahrerlaubnis',
    months: 60,
    validity: '5 Jahre (Klassen C/CE befristet)',
    remindDays: 90,
    requiredFor: 'Fahrer auf Tour',
    proof: 'Original vorgelegt, Klassen und Ablaufdatum übernommen',
    purpose: 'Einsatz nur mit gültiger Fahrerlaubnis',
    law: '§ 21 StVG, § 23 FeV',
    deletion: '1 Jahr nach Ablauf oder Austritt',
    visibleTo: DRIVING,
  },
  {
    id: 'fs_kontrolle',
    label: 'Führerscheinkontrolle',
    short: 'FS-Kontrolle',
    group: 'Fahrerlaubnis',
    months: 6,
    validity: 'halbjährlich',
    remindDays: 30,
    isCheck: true,
    requiredFor: 'Fahrer auf Tour',
    proof: 'Sichtprüfung des Originals durch Teamleitung, am Terminal bestätigt',
    purpose: 'Halterpflicht: Fahrerlaubnis regelmäßig prüfen',
    law: '§ 21 Abs. 1 Nr. 2 StVG',
    deletion: '1 Jahr nach Austritt',
    visibleTo: DRIVING,
  },
  {
    id: 'bkf',
    label: 'Berufskraftfahrer-Weiterbildung (Schlüsselzahl 95)',
    short: 'BKF 95',
    group: 'Fahrerlaubnis',
    months: 60,
    validity: '5 Jahre, 35 Std. Weiterbildung',
    remindDays: 180,
    requiredFor: 'Fahrer auf Tour',
    proof: 'Eintrag 95 im Führerschein gesehen',
    purpose: 'gewerbliche Güterbeförderung über 3,5 t',
    law: 'BKrFQG',
    deletion: '1 Jahr nach Ablauf oder Austritt',
    visibleTo: DRIVING,
  },
  {
    id: 'stapler',
    label: 'Fahrausweis Flurförderzeuge (Staplerschein)',
    short: 'Staplerschein',
    group: 'Flurförderzeuge',
    months: null,
    validity: 'unbefristet',
    remindDays: 0,
    requiredFor: 'Staplerfahrer im Lager',
    proof: 'Ausbildungsnachweis gesehen, schriftliche Beauftragung',
    purpose: 'nur ausgebildete Personen fahren Stapler',
    law: 'DGUV Vorschrift 68 § 7',
    deletion: '1 Jahr nach Austritt',
    visibleTo: PLANNERS,
  },
  {
    id: 'ffz_unterweisung',
    label: 'Unterweisung Flurförderzeuge',
    short: 'Stapler-Unterw.',
    group: 'Flurförderzeuge',
    months: 12,
    validity: 'jährlich',
    remindDays: 30,
    requiredFor: 'Staplerfahrer im Lager',
    proof: 'Teilnahme am Terminal oder auf Papier bestätigt',
    purpose: 'zählt als Staplerfahrer nur mit gültiger Unterweisung',
    law: 'DGUV Grundsatz 308-001',
    deletion: '2 Jahre nach Durchführung',
    visibleTo: PLANNERS,
  },
  {
    id: 'ersthelfer',
    label: 'Ersthelfer (Fortbildung)',
    short: 'Erste Hilfe',
    group: 'Erste Hilfe',
    months: 24,
    validity: 'alle 2 Jahre',
    remindDays: 90,
    requiredFor: 'Teamregel: je Lagerschicht eine Person',
    proof: 'Teilnahmebescheinigung gesehen',
    purpose: 'Erste Hilfe in jeder Schicht sicherstellen',
    law: 'DGUV Vorschrift 1 § 26',
    deletion: '1 Jahr nach Ablauf oder Austritt',
    visibleTo: PLANNERS,
  },
  {
    id: 'unterweisung',
    label: 'Sicherheitsunterweisung',
    short: 'Unterweisung',
    group: 'Arbeitsschutz',
    months: 12,
    validity: 'jährlich',
    remindDays: 42,
    requiredFor: 'alle Mitarbeiter',
    proof: 'Teilnahme am Terminal, in der App oder auf Papier bestätigt',
    purpose: 'jährliche Unterweisung nachweisen',
    law: '§ 12 ArbSchG, DGUV Vorschrift 1 § 4',
    deletion: '2 Jahre nach Durchführung',
    visibleTo: PLANNERS,
  },
];

export const CERT_GROUPS: CertGroup[] = ['Fahrerlaubnis', 'Flurförderzeuge', 'Erste Hilfe', 'Arbeitsschutz'];

export function certType(id: CertTypeId): CertType {
  return CERT_TYPES.find((t) => t.id === id)!;
}

export interface Cert {
  emp: string;
  type: CertTypeId;
  /** ISO date; null = valid without end date. For checks: next due date. */
  until: string | null;
  /** ISO date when the original was last seen or the check was done. */
  seen: string;
  seenBy: string;
  classes?: string;
  /** Reminder already sent (ISO date). */
  reminded?: string;
}

const LEAD = 'Andrea Lechner';
const HR = 'Sabine Kerschl';

/** Demo data, relative to the demo day Mo 30.11.2026 and the plan week KW 50. */
export const CERTS: Cert[] = [
  // Drivers
  { emp: 'jonas', type: 'fs_ce', until: '2029-03-14', seen: '2026-10-05', seenBy: LEAD, classes: 'B, BE, C1, C, CE' },
  { emp: 'jonas', type: 'fs_kontrolle', until: '2027-04-05', seen: '2026-10-05', seenBy: LEAD },
  { emp: 'jonas', type: 'bkf', until: '2028-06-30', seen: '2026-10-05', seenBy: LEAD },
  { emp: 'mehmet', type: 'fs_ce', until: '2027-07-22', seen: '2026-05-27', seenBy: LEAD, classes: 'B, C1, C, CE' },
  // Due since 27.11.: the check is still open on the demo day.
  { emp: 'mehmet', type: 'fs_kontrolle', until: '2026-11-27', seen: '2026-05-27', seenBy: LEAD, reminded: '2026-10-28' },
  { emp: 'mehmet', type: 'bkf', until: '2027-07-22', seen: '2026-05-27', seenBy: LEAD },
  // Licence class CE runs out in January: reminder, still valid for KW 50.
  { emp: 'anna', type: 'fs_ce', until: '2027-01-15', seen: '2026-09-14', seenBy: LEAD, classes: 'B, BE, C1, C, CE', reminded: '2026-10-17' },
  { emp: 'anna', type: 'fs_kontrolle', until: '2027-03-14', seen: '2026-09-14', seenBy: LEAD },
  { emp: 'anna', type: 'bkf', until: '2027-01-15', seen: '2026-09-14', seenBy: LEAD, reminded: '2026-07-19' },
  { emp: 'daniel', type: 'fs_ce', until: '2030-11-03', seen: '2026-06-30', seenBy: LEAD, classes: 'B, C, CE' },
  { emp: 'daniel', type: 'fs_kontrolle', until: '2026-12-30', seen: '2026-06-30', seenBy: LEAD },
  { emp: 'daniel', type: 'bkf', until: '2027-02-20', seen: '2026-06-30', seenBy: LEAD },
  // Forklift
  { emp: 'aylin', type: 'stapler', until: null, seen: '2023-05-12', seenBy: HR },
  { emp: 'aylin', type: 'ffz_unterweisung', until: '2027-05-12', seen: '2026-05-12', seenBy: LEAD },
  { emp: 'piotr', type: 'stapler', until: null, seen: '2021-12-08', seenBy: HR },
  // Runs out on Tue 08.12.: from then on Piotr does not count as forklift driver.
  { emp: 'piotr', type: 'ffz_unterweisung', until: '2026-12-08', seen: '2025-12-08', seenBy: LEAD },
  { emp: 'tobias', type: 'stapler', until: null, seen: '2022-09-03', seenBy: HR },
  { emp: 'tobias', type: 'ffz_unterweisung', until: '2027-09-03', seen: '2026-09-03', seenBy: LEAD },
  { emp: 'florian', type: 'stapler', until: null, seen: '2019-02-18', seenBy: HR },
  { emp: 'florian', type: 'ffz_unterweisung', until: '2027-02-18', seen: '2026-02-18', seenBy: LEAD },
  // First aid
  { emp: 'aylin', type: 'ersthelfer', until: '2028-03-20', seen: '2026-03-20', seenBy: HR },
  { emp: 'tobias', type: 'ersthelfer', until: '2027-10-09', seen: '2025-10-09', seenBy: HR },
  { emp: 'florian', type: 'ersthelfer', until: '2027-04-23', seen: '2025-04-23', seenBy: HR },
  { emp: 'julia', type: 'ersthelfer', until: '2028-06-11', seen: '2026-06-11', seenBy: HR },
  // Annual safety briefing (everybody)
  ...EMPLOYEES.filter((e) => !['lena', 'maria', 'josef'].includes(e.id)).map(
    (e): Cert => ({ emp: e.id, type: 'unterweisung', until: '2027-03-16', seen: '2026-03-16', seenBy: LEAD }),
  ),
  { emp: 'josef', type: 'unterweisung', until: '2027-11-02', seen: '2026-11-02', seenBy: LEAD },
  { emp: 'lena', type: 'unterweisung', until: '2026-12-31', seen: '2025-12-31', seenBy: LEAD },
  { emp: 'maria', type: 'unterweisung', until: '2026-11-15', seen: '2025-11-15', seenBy: LEAD, reminded: '2026-10-04' },
];

// ---------------------------------------------------------------------------
// Dates

export function parseIso(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function fmtIso(s: string | null, short = false): string {
  if (!s) return 'unbefristet';
  const [y, m, d] = s.split('-');
  return short ? `${d}.${m}.${y.slice(2)}` : `${d}.${m}.${y}`;
}

export function addMonths(d: Date, months: number): Date {
  const x = new Date(d);
  x.setMonth(x.getMonth() + months);
  return x;
}

export function daysUntil(s: string, from: Date = TODAY): number {
  return Math.round((parseIso(s).getTime() - from.getTime()) / 86400000);
}

// ---------------------------------------------------------------------------
// Status and requirements

export type CertStatus = 'ok' | 'bald' | 'abgelaufen' | 'fehlt';

export function findCert(certs: Cert[], empId: string, type: CertTypeId): Cert | undefined {
  return certs.find((c) => c.emp === empId && c.type === type);
}

/** Valid on that day (the expiry day itself still counts). */
export function validOn(c: Cert | undefined, on: Date): boolean {
  return !!c && (c.until === null || parseIso(c.until).getTime() >= on.getTime());
}

export function certStatus(c: Cert | undefined, on: Date = TODAY): CertStatus {
  if (!c) return 'fehlt';
  if (c.until === null) return 'ok';
  if (!validOn(c, on)) return 'abgelaufen';
  return daysUntil(c.until, on) <= certType(c.type).remindDays ? 'bald' : 'ok';
}

export function statusLabel(s: CertStatus, type: CertTypeId): string {
  const check = certType(type).isCheck;
  if (s === 'ok') return check ? 'erledigt' : 'gültig';
  if (s === 'bald') return check ? 'bald fällig' : 'läuft bald ab';
  if (s === 'abgelaufen') return check ? 'fällig' : 'abgelaufen';
  return 'nicht hinterlegt';
}

export function statusTone(s: CertStatus): 'ok' | 'warn' | 'bad' | 'neutral' {
  return s === 'ok' ? 'ok' : s === 'bald' ? 'warn' : s === 'abgelaufen' ? 'bad' : 'neutral';
}

/** Proofs a person needs for a shift (beyond what only counts towards a team quota). */
export function requiredFor(e: Employee, code: ShiftCode): CertTypeId[] {
  const out: CertTypeId[] = ['unterweisung'];
  if (code === 'T' && e.job.startsWith('Fahrer')) out.push('fs_ce', 'fs_kontrolle', 'bkf');
  return out;
}

/** Types that should exist for a person at all (for the matrix: "nicht hinterlegt"). */
export function expectedTypes(e: Employee): CertTypeId[] {
  const out: CertTypeId[] = ['unterweisung'];
  if (e.job.startsWith('Fahrer')) out.push('fs_ce', 'fs_kontrolle', 'bkf');
  if (e.quals.includes('stapler')) out.push('stapler', 'ffz_unterweisung');
  if (e.quals.includes('ersthelfer')) out.push('ersthelfer');
  return out;
}

const QUAL_CERTS: Record<Qualification, CertTypeId[]> = {
  stapler: ['stapler', 'ffz_unterweisung'],
  fs_ce: ['fs_ce', 'fs_kontrolle', 'bkf'],
  ersthelfer: ['ersthelfer'],
};

/** A qualification counts on a day only if all its proofs are valid then. */
export function hasQual(certs: Cert[], e: Employee, q: Qualification, day: number | Date): boolean {
  const on = typeof day === 'number' ? dayDate(day) : day;
  return e.quals.includes(q) && QUAL_CERTS[q].every((t) => validOn(findCert(certs, e.id, t), on));
}

/** How a reminder reaches the person; works without a private phone. */
export function reminderWay(e: Employee): string {
  if (e.mode === 'app') return 'Mitteilung in der App';
  if (e.mode === 'vorgesetzt') return 'über Teamleitung, Aushang';
  return 'Hinweis am Terminal';
}

export function canSee(role: RoleId, type: CertTypeId): boolean {
  return certType(type).visibleTo.includes(role);
}
