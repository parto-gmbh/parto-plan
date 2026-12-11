// Roster checks and the suggestion algorithm.
// The software only suggests; a human always publishes (decision C9).
// Legal limits warn and can be overridden with a logged reason (C10).

import { ABSENCES, AVAILABILITY, Availability, DAY_SHORT, DEMAND, EMPLOYEES, Employee, FIRST_AID_RULE, PLAN_RULES, PlanRule, SHIFTS, ShiftCode, WISHES, dayDate, emp, fmtDate } from './data';
import { CERTS, Cert, CertTypeId, certType, findCert, fmtIso, hasQual, requiredFor, validOn } from './certs';

/** Per-company planning settings that the team lead can change in the demo. */
export interface PlanContext {
  avail: Record<string, Availability>;
  rules: PlanRule[];
  certs: Cert[];
}

export const DEFAULT_CONTEXT: PlanContext = { avail: AVAILABILITY, rules: PLAN_RULES, certs: CERTS };

/** Required proofs that are not valid on that day. */
export function missingCerts(ctx: PlanContext, e: Employee, day: number, code: ShiftCode): CertTypeId[] {
  return requiredFor(e, code).filter((t) => !validOn(findCert(ctx.certs, e.id, t), dayDate(day)));
}

export function isAvailable(ctx: PlanContext, empId: string, day: number, code: ShiftCode): boolean {
  const a = ctx.avail[empId];
  return !a || (a.days.includes(day) && a.shifts.includes(code));
}

export function availText(a: Availability | undefined): string {
  if (!a) return 'keine Einschränkung';
  const days = a.days.map((d) => DAY_SHORT[d]).join(', ');
  const shifts = a.shifts.map((c) => SHIFTS[c].label).join(', ');
  return `${days} · ${shifts}`;
}

/** The colleague that rule `r` pairs with `empId`, if any. */
function partner(r: PlanRule, empId: string): string | null {
  return r.a === empId ? r.b : r.b === empId ? r.a : null;
}

export type Plan = Record<string, ShiftCode>;

export const key = (empId: string, day: number) => `${empId}:${day}`;

export function isAbsent(empId: string, day: number): boolean {
  return (ABSENCES[empId] ?? []).includes(day);
}

export function wishFor(empId: string, day: number) {
  return WISHES.find((w) => w.emp === empId && w.day === day);
}

export function plannedHours(plan: Plan, empId: string): number {
  let h = 0;
  for (let d = 0; d < 7; d++) {
    const s = plan[key(empId, d)];
    if (s) h += SHIFTS[s].paidHours;
  }
  return h;
}

export function saturdays(plan: Plan, empId: string): number {
  return plan[key(empId, 5)] ? 1 : 0;
}

/** Hours of rest between the shift on `day` and the shift on `day + 1`. */
export function restHours(a: ShiftCode, b: ShiftCode): number {
  return 24 - SHIFTS[a].end + SHIFTS[b].start;
}

export type WarningKind = 'recht' | 'nachweis' | 'besetzung' | 'qualifikation' | 'verfuegbar' | 'regel' | 'wunsch' | 'hinweis';

export interface RosterWarning {
  id: string;
  kind: WarningKind;
  title: string;
  detail: string;
  law?: string;
  cells: string[];
  /** Legal warnings must be fixed or overridden with a reason before publishing. */
  blocking: boolean;
}

export const KIND_LABEL: Record<WarningKind, string> = {
  recht: 'Gesetz',
  nachweis: 'Nachweis',
  besetzung: 'Besetzung',
  qualifikation: 'Qualifikation',
  verfuegbar: 'Verfügbarkeit',
  regel: 'Planungsregel',
  wunsch: 'Wunsch',
  hinweis: 'Hinweis',
};

const fmtH = (h: number) => h.toLocaleString('de-DE', { maximumFractionDigits: 1 });

export function checkPlan(plan: Plan, ctx: PlanContext = DEFAULT_CONTEXT): RosterWarning[] {
  const out: RosterWarning[] = [];

  for (const e of EMPLOYEES) {
    // Rest period, § 5 ArbZG
    for (let d = 0; d < 6; d++) {
      const a = plan[key(e.id, d)];
      const b = plan[key(e.id, d + 1)];
      if (a && b) {
        const r = restHours(a, b);
        if (r < 11) {
          out.push({
            id: `rest:${e.id}:${d}`,
            kind: 'recht',
            title: `${e.name}: Ruhezeit ${fmtH(r)} Std. statt 11 Std.`,
            detail: `Zwischen ${DAY_SHORT[d]} ${SHIFTS[a].label} (bis ${SHIFTS[a].end}:00) und ${DAY_SHORT[d + 1]} ${SHIFTS[b].label} (ab ${SHIFTS[b].start}:00).`,
            law: '§ 5 ArbZG',
            cells: [key(e.id, d), key(e.id, d + 1)],
            blocking: true,
          });
        }
      }
    }
    // Sunday rest, § 9 ArbZG
    if (plan[key(e.id, 6)]) {
      out.push({
        id: `sunday:${e.id}`,
        kind: 'recht',
        title: `${e.name}: Arbeit am Sonntag`,
        detail: 'Sonntagsarbeit nur mit Ausnahme nach § 10 ArbZG und Ersatzruhetag.',
        law: '§§ 9–11 ArbZG',
        cells: [key(e.id, 6)],
        blocking: true,
      });
    }
    // Weekly hours
    const h = plannedHours(plan, e.id);
    if (h > 48) {
      out.push({
        id: `max48:${e.id}`,
        kind: 'recht',
        title: `${e.name}: ${fmtH(h)} Std. in der Woche`,
        detail: 'Mehr als 48 Std. pro Woche nur mit Ausgleich auf durchschnittlich 8 Std. pro Werktag.',
        law: '§ 3 ArbZG',
        cells: [],
        blocking: true,
      });
    } else if (h > e.weeklyHours) {
      out.push({
        id: `over:${e.id}`,
        kind: 'hinweis',
        title: `${e.name}: ${fmtH(h)} Std. geplant, Soll ${fmtH(e.weeklyHours)} Std.`,
        detail: e.minijob
          ? 'Minijob: Verdienstgrenze und Zeitaufzeichnung prüfen (§ 17 MiLoG).'
          : 'Mehrarbeit ist mitbestimmungspflichtig (§ 87 Abs. 1 Nr. 3 BetrVG).',
        cells: [],
        blocking: false,
      });
    }
    // Fixed availability
    for (let d = 0; d < 7; d++) {
      const c = plan[key(e.id, d)];
      if (c && !isAvailable(ctx, e.id, d, c)) {
        out.push({
          id: `avail:${e.id}:${d}`,
          kind: 'verfuegbar',
          title: `${e.name}: ${DAY_SHORT[d]} ${SHIFTS[c].label} außerhalb der Verfügbarkeit`,
          detail: `Vereinbart: ${availText(ctx.avail[e.id])}. Nur nach Absprache einplanen.`,
          cells: [key(e.id, d)],
          blocking: false,
        });
      }
    }
    // Induction: the new colleague works in the same shift as the mentor
    for (const r of ctx.rules.filter((x) => x.kind === 'pate' && x.a === e.id)) {
      for (let d = 0; d < 7; d++) {
        const c = plan[key(e.id, d)];
        if (c && plan[key(r.b, d)] !== c) {
          out.push({
            id: `pate:${r.id}:${d}`,
            kind: 'regel',
            title: `${DAY_SHORT[d]} ${SHIFTS[c].label}: ${e.name} ohne Pate ${emp(r.b).name}`,
            detail: `Planungsregel „Einarbeitung“ bis ${r.until}.`,
            cells: [key(e.id, d)],
            blocking: false,
          });
        }
      }
    }
    // Required proofs (licence, licence check, safety briefing), phrased as the next step
    const byType = new Map<CertTypeId, number[]>();
    for (let d = 0; d < 7; d++) {
      const c = plan[key(e.id, d)];
      if (c) for (const t of missingCerts(ctx, e, d, c)) byType.set(t, [...(byType.get(t) ?? []), d]);
    }
    for (const [t, days] of byType) {
      const ct = certType(t);
      const cert = findCert(ctx.certs, e.id, t);
      const since = cert?.until ? (ct.isCheck ? `fällig seit ${fmtIso(cert.until)}` : `gültig bis ${fmtIso(cert.until)}`) : 'noch nicht hinterlegt';
      out.push({
        id: `cert:${e.id}:${t}`,
        kind: 'nachweis',
        title: ct.isCheck ? `${e.name}: ${ct.label} bestätigen` : `${e.name}: ${ct.label} erneuern`,
        detail: `${ct.requiredFor}, ${since}. Betrifft ${days.map((d) => DAY_SHORT[d]).join(', ')}. Nach Bestätigung unter Stammdaten › Nachweise ist der Einsatz frei.`,
        law: ct.law,
        cells: days.map((d) => key(e.id, d)),
        blocking: false,
      });
    }
    // A forklift driver counts only with a valid briefing
    if (e.quals.includes('stapler')) {
      const days = [0, 1, 2, 3, 4, 5, 6].filter((d) => plan[key(e.id, d)] && SHIFTS[plan[key(e.id, d)]].area === 'lager' && !hasQual(ctx.certs, e, 'stapler', d));
      const cert = findCert(ctx.certs, e.id, 'ffz_unterweisung');
      if (days.length) {
        out.push({
          id: `ffz:${e.id}`,
          kind: 'nachweis',
          title: `${e.name}: Unterweisung Flurförderzeuge auffrischen`,
          detail: `${cert?.until ? `Gültig bis ${fmtIso(cert.until)}` : 'Nicht hinterlegt'}. Bis zur Unterweisung zählt ${e.first} am ${days.map((d) => `${DAY_SHORT[d]} ${fmtDate(dayDate(d))}`).join(', ')} nicht als Staplerfahrer.`,
          law: certType('ffz_unterweisung').law,
          cells: days.map((d) => key(e.id, d)),
          blocking: false,
        });
      }
    }
    // Wishes
    for (let d = 0; d < 7; d++) {
      const w = wishFor(e.id, d);
      if (w?.kind === 'kann_nicht' && plan[key(e.id, d)]) {
        out.push({
          id: `wish:${e.id}:${d}`,
          kind: 'wunsch',
          title: `${e.name} kann am ${DAY_SHORT[d]} nicht`,
          detail: 'Eingetragener Wunsch. Ein Grund ist nicht nötig und wird nicht angezeigt.',
          cells: [key(e.id, d)],
          blocking: false,
        });
      }
    }
  }

  // Coverage and qualification per shift and day
  for (const code of Object.keys(DEMAND) as ShiftCode[]) {
    DEMAND[code].forEach((dem, d) => {
      if (!dem) return;
      const people = EMPLOYEES.filter((e) => plan[key(e.id, d)] === code);
      if (people.length < dem.min) {
        out.push({
          id: `cov:${code}:${d}`,
          kind: 'besetzung',
          title: `${DAY_SHORT[d]} ${areaShift(code)}: ${people.length} von ${dem.min} Personen`,
          detail: coverDetail(plan, ctx, d, code),
          cells: [],
          blocking: false,
        });
      }
      if (SHIFTS[code].area === 'lager' && people.length && !people.some((e) => hasQual(ctx.certs, e, 'ersthelfer', d))) {
        out.push({
          id: `aid:${code}:${d}`,
          kind: 'regel',
          title: `${DAY_SHORT[d]} ${areaShift(code)}: keine Person mit Erste-Hilfe-Ausbildung`,
          detail: `Teamregel: ${FIRST_AID_RULE}.`,
          cells: people.map((e) => key(e.id, d)),
          blocking: false,
        });
      }
      if (dem.stapler) {
        const n = people.filter((e) => hasQual(ctx.certs, e, 'stapler', d)).length;
        if (n < dem.stapler) {
          out.push({
            id: `qual:${code}:${d}`,
            kind: 'qualifikation',
            title: `${DAY_SHORT[d]} ${areaShift(code)}: ${n} von ${dem.stapler} mit Staplerschein`,
            detail: 'Es zählen nur Personen mit gültigem Staplerschein und Unterweisung.',
            cells: people.map((e) => key(e.id, d)),
            blocking: false,
          });
        }
      }
    });
  }

  const order: WarningKind[] = ['recht', 'nachweis', 'qualifikation', 'besetzung', 'verfuegbar', 'regel', 'wunsch', 'hinweis'];
  return out.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
}

/** Name the people who could work once a proof is renewed, so the gap has a next step. */
function coverDetail(plan: Plan, ctx: PlanContext, d: number, code: ShiftCode): string {
  const blocked = EMPLOYEES.filter((e) => e.area === SHIFTS[code].area && !plan[key(e.id, d)] && !isAbsent(e.id, d)).flatMap((e) => {
    const m = missingCerts(ctx, e, d, code);
    return m.length ? [`${e.name} (${m.map((t) => certType(t).label).join(', ')})`] : [];
  });
  return blocked.length ? `Mindestbesetzung nicht erreicht. Nach Bestätigung des Nachweises einsetzbar: ${blocked.join(', ')}.` : 'Mindestbesetzung nicht erreicht.';
}

export function areaShift(code: ShiftCode): string {
  return code === 'T' ? 'Touren' : `Lager ${SHIFTS[code].label}`;
}

function restOk(plan: Plan, e: Employee, d: number, code: ShiftCode): boolean {
  const prev = d > 0 ? plan[key(e.id, d - 1)] : undefined;
  const next = d < 6 ? plan[key(e.id, d + 1)] : undefined;
  if (prev && restHours(prev, code) < 11) return false;
  if (next && restHours(code, next) < 11) return false;
  return true;
}

/**
 * Fill open slots from demand, qualification, contracted hours, absences,
 * wishes and rest periods. Manual entries are kept as they are; the planner
 * decides about them.
 */
export function suggest(current: Plan, ctx: PlanContext = DEFAULT_CONTEXT): { plan: Plan; added: number } {
  const plan: Plan = { ...current };
  let added = 0;
  const codes: ShiftCode[] = ['F', 'S', 'T'];

  // Saturday first: it has the fewest volunteers and must be shared fairly.
  for (const d of [5, 0, 1, 2, 3, 4]) {
    for (const code of codes) {
      const dem = DEMAND[code][d];
      if (!dem) continue;
      const area = SHIFTS[code].area;
      const assigned = () => EMPLOYEES.filter((e) => plan[key(e.id, d)] === code);

      while (assigned().length < dem.min) {
        const stapler = (e: Employee) => hasQual(ctx.certs, e, 'stapler', d);
        const needStapler = dem.stapler ? assigned().filter(stapler).length < dem.stapler : false;
        const eligible = (e: Employee) =>
          e.area === area &&
          !plan[key(e.id, d)] &&
          !isAbsent(e.id, d) &&
          wishFor(e.id, d)?.kind !== 'kann_nicht' &&
          isAvailable(ctx, e.id, d, code) &&
          missingCerts(ctx, e, d, code).length === 0 &&
          plannedHours(plan, e.id) + SHIFTS[code].paidHours <= e.weeklyHours + 0.01 &&
          restOk(plan, e, d, code);
        // A colleague in induction only works in a shift where the mentor is or can still join.
        const mentorOk = (e: Employee) =>
          ctx.rules.every((r) => r.kind !== 'pate' || r.a !== e.id || plan[key(r.b, d)] === code || (!plan[key(r.b, d)] && eligible(emp(r.b))));
        const candidates = EMPLOYEES.filter((e) => eligible(e) && mentorOk(e));
        if (!candidates.length) break;
        const score = (e: Employee) => {
          let s = plannedHours(plan, e.id) / e.weeklyHours; // fill evenly
          if (needStapler && stapler(e)) s -= 2;
          if (needStapler && !stapler(e)) s += 2;
          const w = wishFor(e.id, d);
          if (w?.kind === 'gern' && (!w.shift || w.shift === code)) s -= 1.5;
          if (d === 5) s += saturdayCount(plan, e.id) * 0.5; // spread Saturdays fairly
          const aid = (x: Employee) => hasQual(ctx.certs, x, 'ersthelfer', d);
          const needAid = area === 'lager' && !assigned().some(aid);
          if (needAid && aid(e)) s -= 1;
          for (const r of ctx.rules) {
            const p = partner(r, e.id);
            if (!p) continue;
            const together = plan[key(p, d)] === code;
            if (r.kind === 'pate' && r.a === e.id) s += together ? -2 : 3; // new colleague only with mentor
            else if (together) s -= r.kind === 'pate' ? 2 : 1;
          }
          return s;
        };
        candidates.sort((a, b) => score(a) - score(b) || a.name.localeCompare(b.name));
        const chosen = candidates[0];
        plan[key(chosen.id, d)] = code;
        added++;
        // Bring the mentor into the same shift.
        for (const r of ctx.rules) {
          if (r.kind === 'pate' && r.a === chosen.id && !plan[key(r.b, d)] && eligible(emp(r.b))) {
            plan[key(r.b, d)] = code;
            added++;
          }
        }
      }
    }
  }
  return { plan, added };
}

function saturdayCount(plan: Plan, empId: string): number {
  // In a real system this would look back over several weeks.
  const history: Record<string, number> = { florian: 2, tobias: 1, jonas: 2, mehmet: 1 };
  return (history[empId] ?? 0) + saturdays(plan, empId);
}

export function employeeName(id: string): string {
  return emp(id).name;
}
