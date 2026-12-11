// Demo data for the clickable prototype. Everything here is fictional:
// no real customers, employees or addresses.

/** Fictional beverage wholesaler in Bavaria. */
export const COMPANY = {
  name: 'Musterbräu Getränkegroßhandel GmbH',
  short: 'Musterbräu Getränke',
  site: 'Standort Musterfing (Oberbayern)',
  phone: '08000 000 000 (Demo)',
};

/** The demo "today" is Monday 30.11.2026 (KW 49). */
export const TODAY = new Date(2026, 10, 30);
/** The roster being planned: KW 50, Monday 07.12.2026 to Sunday 13.12.2026. */
export const WEEK_START = new Date(2026, 11, 7);
export const PLAN_WEEK = 50;
export const DAY_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
export const DAY_LONG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

export function dayDate(i: number): Date {
  const d = new Date(WEEK_START);
  d.setDate(d.getDate() + i);
  return d;
}

export function fmtDate(d: Date, opts: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit' }): string {
  return d.toLocaleDateString('de-DE', opts);
}

export function fmtTime(d: Date): string {
  return d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
}

export type Area = 'lager' | 'touren';
export type WorkMode = 'app' | 'terminal' | 'papier' | 'vorgesetzt';
export type Qualification = 'stapler' | 'fs_ce' | 'ersthelfer';

export interface Employee {
  id: string;
  name: string;
  first: string;
  job: string;
  area: Area;
  quals: Qualification[];
  weeklyHours: number;
  mode: WorkMode;
  pin: string; // demo PIN for the terminal
  minijob?: boolean;
}

export const MODE_LABEL: Record<WorkMode, string> = {
  app: 'Eigenes Gerät / Diensthandy',
  terminal: 'Terminal am Standort',
  papier: 'Papier + Terminal',
  vorgesetzt: 'Erfassung durch Vorgesetzte',
};

export const QUAL_LABEL: Record<Qualification, string> = {
  stapler: 'Staplerschein',
  fs_ce: 'Führerschein CE',
  ersthelfer: 'Ersthelfer',
};

export const EMPLOYEES: Employee[] = [
  { id: 'aylin', name: 'Aylin Kaya', first: 'Aylin', job: 'Lager', area: 'lager', quals: ['stapler', 'ersthelfer'], weeklyHours: 38.5, mode: 'terminal', pin: '1111' },
  { id: 'piotr', name: 'Piotr Nowak', first: 'Piotr', job: 'Lager', area: 'lager', quals: ['stapler'], weeklyHours: 38.5, mode: 'terminal', pin: '2222' },
  { id: 'tobias', name: 'Tobias Gruber', first: 'Tobias', job: 'Lager', area: 'lager', quals: ['stapler', 'ersthelfer'], weeklyHours: 38.5, mode: 'app', pin: '3333' },
  { id: 'florian', name: 'Florian Brandl', first: 'Florian', job: 'Lager', area: 'lager', quals: ['stapler', 'ersthelfer'], weeklyHours: 38.5, mode: 'terminal', pin: '4444' },
  { id: 'josef', name: 'Josef Wimmer', first: 'Josef', job: 'Lager', area: 'lager', quals: [], weeklyHours: 38.5, mode: 'vorgesetzt', pin: '5555' },
  { id: 'julia', name: 'Julia Neumann', first: 'Julia', job: 'Lager (Teilzeit)', area: 'lager', quals: ['ersthelfer'], weeklyHours: 30, mode: 'app', pin: '6666' },
  { id: 'lena', name: 'Lena Hofer', first: 'Lena', job: 'Lager (Teilzeit)', area: 'lager', quals: [], weeklyHours: 22.5, mode: 'terminal', pin: '7777' },
  { id: 'maria', name: 'Maria Popescu', first: 'Maria', job: 'Lager (Minijob)', area: 'lager', quals: [], weeklyHours: 7.5, mode: 'vorgesetzt', pin: '8888', minijob: true },
  { id: 'jonas', name: 'Jonas Weber', first: 'Jonas', job: 'Fahrer', area: 'touren', quals: ['fs_ce'], weeklyHours: 38.5, mode: 'app', pin: '1212' },
  { id: 'mehmet', name: 'Mehmet Demir', first: 'Mehmet', job: 'Fahrer', area: 'touren', quals: ['fs_ce'], weeklyHours: 38.5, mode: 'papier', pin: '2323' },
  { id: 'anna', name: 'Anna Bauer', first: 'Anna', job: 'Fahrerin', area: 'touren', quals: ['fs_ce'], weeklyHours: 38.5, mode: 'app', pin: '3434' },
  { id: 'daniel', name: 'Daniel Wolf', first: 'Daniel', job: 'Fahrer', area: 'touren', quals: ['fs_ce'], weeklyHours: 38.5, mode: 'terminal', pin: '4545' },
  { id: 'felix', name: 'Felix Graf', first: 'Felix', job: 'Beifahrer', area: 'touren', quals: [], weeklyHours: 30, mode: 'app', pin: '5656' },
];

/** The team lead uses the terminal in supervisor mode and plans the roster. */
export const LEAD = { id: 'andrea', name: 'Andrea Lechner', first: 'Andrea', job: 'Teamleitung Lager & Touren', pin: '9999' };

export function emp(id: string): Employee {
  const e = EMPLOYEES.find((x) => x.id === id);
  if (!e) throw new Error(`Unknown employee ${id}`);
  return e;
}

// ---------------------------------------------------------------------------
// Shifts and demand

export type ShiftCode = 'F' | 'S' | 'T';

export interface ShiftDef {
  code: ShiftCode;
  label: string;
  area: Area;
  start: number; // hours
  end: number;
  paidHours: number; // after 30 min break
}

export const SHIFTS: Record<ShiftCode, ShiftDef> = {
  F: { code: 'F', label: 'Früh', area: 'lager', start: 6, end: 14, paidHours: 7.5 },
  S: { code: 'S', label: 'Spät', area: 'lager', start: 14, end: 22, paidHours: 7.5 },
  T: { code: 'T', label: 'Tour', area: 'touren', start: 7, end: 15, paidHours: 7.5 },
};

export function shiftTime(s: ShiftDef): string {
  const f = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}:${h % 1 ? '30' : '00'}`;
  return `${f(s.start)}–${f(s.end)}`;
}

export interface Demand {
  min: number;
  stapler?: number;
}

/** Minimum staffing per shift and weekday (index 0 = Monday). Sunday closed. */
export const DEMAND: Record<ShiftCode, (Demand | null)[]> = {
  F: [{ min: 3, stapler: 2 }, { min: 3, stapler: 2 }, { min: 3, stapler: 2 }, { min: 3, stapler: 2 }, { min: 3, stapler: 2 }, { min: 2, stapler: 1 }, null],
  S: [{ min: 3, stapler: 1 }, { min: 3, stapler: 1 }, { min: 3, stapler: 1 }, { min: 3, stapler: 1 }, { min: 3, stapler: 1 }, null, null],
  T: [{ min: 4 }, { min: 4 }, { min: 4 }, { min: 4 }, { min: 4 }, { min: 2 }, null],
};

/** The current, already published week (KW 49), one entry per weekday. */
export const CURRENT_WEEK: Record<string, (ShiftCode | 'abw' | null)[]> = {
  aylin: ['S', 'F', 'F', 'S', 'S', null, null],
  piotr: ['F', 'F', 'S', 'S', 'S', null, null],
  tobias: [null, 'S', 'S', 'S', null, 'F', null],
  florian: ['F', 'S', 'S', 'F', 'F', null, null],
  josef: ['S', 'S', 'F', 'F', 'F', null, null],
  julia: ['F', 'F', null, 'S', 'S', null, null],
  lena: ['S', null, 'F', null, 'F', null, null],
  maria: [null, null, null, null, null, 'F', null],
  jonas: ['T', 'T', 'T', 'T', 'T', null, null],
  mehmet: ['T', 'T', 'T', 'T', null, 'T', null],
  anna: ['T', 'T', 'abw', 'abw', 'T', null, null],
  daniel: ['T', null, 'T', 'T', 'T', 'T', null],
  felix: [null, 'T', 'T', 'T', 'T', null, null],
};

/** Approved absences. The planner only sees "abwesend", never the reason. */
export const ABSENCES: Record<string, number[]> = {
  piotr: [0, 1, 2],
  anna: [3, 4],
};

export type WishKind = 'kann_nicht' | 'gern';
export interface Wish {
  emp: string;
  day: number;
  kind: WishKind;
  shift?: ShiftCode;
}

export const WISHES: Wish[] = [
  { emp: 'lena', day: 1, kind: 'kann_nicht' },
  { emp: 'tobias', day: 2, kind: 'gern', shift: 'S' },
  { emp: 'tobias', day: 3, kind: 'gern', shift: 'S' },
  { emp: 'julia', day: 5, kind: 'kann_nicht' },
  { emp: 'maria', day: 5, kind: 'gern', shift: 'F' },
  { emp: 'daniel', day: 4, kind: 'kann_nicht' },
];

/**
 * Fixed availability (contract or agreement), e.g. "Minijob, only Fri and Sat early".
 * No entry means no restriction. The reason is never stored.
 */
export interface Availability {
  days: number[];
  shifts: ShiftCode[];
}

export const AVAILABILITY: Record<string, Availability> = {
  maria: { days: [4, 5], shifts: ['F'] },
  julia: { days: [0, 1, 2, 3], shifts: ['F', 'S'] },
};

/**
 * Planning rules between people. Always phrased positively (who works together),
 * visible to planners and the person concerned, with an end date; changes are logged.
 */
export type RuleKind = 'pate' | 'zusammen';
export interface PlanRule {
  id: string;
  kind: RuleKind;
  a: string;
  b: string;
  until: string;
  by: string;
}

export const RULE_LABEL: Record<RuleKind, string> = {
  pate: 'Einarbeitung: arbeitet zusammen mit Pate',
  zusammen: 'Arbeiten gern zusammen',
};

export const PLAN_RULES: PlanRule[] = [
  { id: 'r1', kind: 'pate', a: 'josef', b: 'florian', until: '31.12.2026', by: 'Andrea Lechner' },
  { id: 'r2', kind: 'zusammen', a: 'jonas', b: 'felix', until: '31.05.2027', by: 'Andrea Lechner' },
];

/** Team rule for every warehouse shift. */
export const FIRST_AID_RULE = 'Je Lagerschicht mindestens eine Person mit Erste-Hilfe-Ausbildung';

/** Short-notice call-off this morning. Only "abwesend" is shown, never a reason. */
export const TODAY_CALLOFF = { emp: 'aylin', at: '05:20', via: 'App' };

/** Entries the team lead placed by hand before asking for a suggestion. */
export const INITIAL_PLAN: Record<string, ShiftCode> = {
  'aylin:0': 'S',
  'aylin:1': 'F', // deliberately violates the 11 h rest period
  'florian:0': 'F',
  'tobias:0': 'F',
  'jonas:0': 'T',
  'mehmet:0': 'T',
  'anna:0': 'T',
  'daniel:0': 'T',
  'lena:1': 'F', // conflicts with Lena's "kann nicht" wish
};

// ---------------------------------------------------------------------------
// Tours

export type ProofKind = 'Unterschrift' | 'Foto' | 'Code';

export interface Stop {
  id: string;
  window: string;
  customer: string;
  street: string;
  city: string;
  note?: string;
  service: string;
  proof: ProofKind;
}

export interface Tour {
  id: string;
  name: string;
  driver: string;
  vehicle: string;
  depart: string;
  stops: Stop[];
}

export const TOURS: Tour[] = [
  {
    id: 'T3',
    name: 'Tour 3 · Gastronomie Musterfing',
    driver: 'jonas',
    vehicle: 'MB-GH 203 (Lkw 7,5 t, Hebebühne)',
    depart: '07:00',
    stops: [
      { id: 'T3-1', window: '07:30–08:30', customer: 'Gasthof Zur Linde', street: 'Kirchplatz 4', city: '85999 Musterfing', note: 'Einfahrt Hof, Kellerluke', service: '24 Kästen, 4 Fässer 50 l', proof: 'Unterschrift' },
      { id: 'T3-2', window: '08:00–09:00', customer: 'Café am Marktbrunnen', street: 'Marktstraße 17', city: '85999 Musterfing', service: '8 Kästen Limonade, 2 Kästen Wasser', proof: 'Unterschrift' },
      { id: 'T3-3', window: '08:30–10:00', customer: 'Hotel Seeblick', street: 'Seestraße 9', city: '85998 Musterfing-See', note: 'Anlieferung Tiefgarage, Code 4711', service: '40 Kästen, Leergut 35 Kästen', proof: 'Unterschrift' },
      { id: 'T3-4', window: '09:00–11:00', customer: 'Sportheim SV Musterfing', street: 'Am Sportplatz 1', city: '85999 Musterfing', note: 'Schlüssel beim Platzwart', service: '2 Fässer 30 l, 10 Kästen', proof: 'Code' },
      { id: 'T3-5', window: '10:00–12:00', customer: 'Getränkemarkt Kirchberger', street: 'Gewerbering 22', city: '85997 Unterberg', note: 'Rampe 1', service: '6 Paletten gemischt, Leergut 4 Paletten', proof: 'Unterschrift' },
      { id: 'T3-6', window: '11:00–12:30', customer: 'Biergarten am Weiher', street: 'Weiherweg 3', city: '85997 Unterberg', service: '6 Fässer 50 l, CO₂-Flasche tauschen', proof: 'Foto' },
      { id: 'T3-7', window: '12:30–14:00', customer: 'Pizzeria Da Marco', street: 'Bahnhofstraße 88', city: '85999 Musterfing', service: '12 Kästen, 1 Karton Wein', proof: 'Unterschrift' },
      { id: 'T3-8', window: '13:00–15:00', customer: 'Vereinsheim Schützen', street: 'Schießstattweg 12', city: '85996 Kirchdorf', note: 'nur bis 14:30 besetzt', service: '1 Fass 50 l, 5 Kästen', proof: 'Foto' },
    ],
  },
  {
    id: 'T5',
    name: 'Tour 5 · Landkreis Süd',
    driver: 'mehmet',
    vehicle: 'MB-GH 205 (Lkw 12 t, Hebebühne)',
    depart: '07:15',
    stops: [
      { id: 'T5-1', window: '07:45–09:00', customer: 'Landgasthof Obermaier', street: 'Dorfstraße 5', city: '85995 Oberhausen', note: 'Tor 2, Hund im Hof', service: '30 Kästen, 6 Fässer 50 l', proof: 'Unterschrift' },
      { id: 'T5-2', window: '08:30–10:00', customer: 'Bäckerei-Café Sonnleitner', street: 'Hauptstraße 11', city: '85995 Oberhausen', service: '6 Kästen Saft, 4 Kästen Wasser', proof: 'Unterschrift' },
      { id: 'T5-3', window: '09:00–11:00', customer: 'Kantine Werk Süd', street: 'Industriestraße 2', city: '85994 Lindach', service: '20 Kästen Wasser, Leergut 18 Kästen', proof: 'Unterschrift' },
      { id: 'T5-4', window: '10:00–12:00', customer: 'Festhalle Lindach', street: 'Festplatz 40', city: '85994 Lindach', note: 'Lieferung für Christkindlmarkt', service: '12 Fässer 50 l, Zapfanlage Leihgerät', proof: 'Code' },
      { id: 'T5-5', window: '11:30–13:00', customer: 'Getränke-Kiosk am Bahnhof', street: 'Bahnhofplatz 7', city: '85994 Lindach', service: '8 Kästen gemischt', proof: 'Unterschrift' },
      { id: 'T5-6', window: '13:00–15:00', customer: 'Alpenhof Wellnesshotel', street: 'Bergweg 19', city: '85993 Hinterberg', service: '25 Kästen, 3 Kartons Wein', proof: 'Foto' },
    ],
  },
];

export const PROBLEM_REASONS = [
  { code: 'A', label: 'Kunde nicht angetroffen' },
  { code: 'B', label: 'Adresse / Zufahrt falsch' },
  { code: 'C', label: 'Ware beschädigt oder fehlt' },
  { code: 'D', label: 'Annahme verweigert' },
  { code: 'E', label: 'Sonstiges' },
];

// ---------------------------------------------------------------------------
// Warehouse tasks (no stock, only people and tasks)

export interface WarehouseTask {
  id: string;
  kind: string;
  title: string;
  detail: string;
  time: string;
}

export const WAREHOUSE_TASKS: WarehouseTask[] = [
  { id: 'L1', kind: 'Wareneingang', title: 'Wareneingang Rampe 2', detail: 'Brauerei-Lieferung · 18 Paletten, Mindesthaltbarkeit prüfen', time: '06:15' },
  { id: 'L2', kind: 'Verladen', title: 'Tour 3 verladen', detail: 'MB-GH 203 · Ladeliste in umgekehrter Stopp-Reihenfolge', time: '06:30' },
  { id: 'L3', kind: 'Verladen', title: 'Tour 5 verladen', detail: 'MB-GH 205 · 9 Paletten, 18 Fässer', time: '06:45' },
  { id: 'L4', kind: 'Leergut', title: 'Leergut sortieren', detail: 'Rücknahme vom Freitag · 22 Paletten nach Sorte', time: '09:00' },
  { id: 'L5', kind: 'Kommissionieren', title: 'Kommissionieren für Dienstag', detail: 'Ladeliste Tour 1 und 2 · 64 Positionen', time: '11:00' },
];

// ---------------------------------------------------------------------------
// Administration data (Stammdaten, time records)

/** Role in Parto Plan (permission bundle), independent of the job title. */
export const ROLE: Record<string, string> = { jonas: 'Mitarbeiter', florian: 'Mitarbeiter + Vorarbeiter Lager' };

/** Badge numbers for the terminal (masked in the UI). */
export function badgeNo(id: string): string {
  const n = [...id].reduce((a, c) => a + c.charCodeAt(0) * 7, 1000) % 9000;
  return `•••• ${String(1000 + n).slice(-4)}`;
}

export interface DayRecord {
  emp: string;
  shift: ShiftCode;
  in: string;
  breakMin: number;
  out: string;
  via: 'Terminal' | 'App' | 'Vorgesetzte' | 'Papier';
  note?: string;
}

/** Friday 27.11.2026, complete and waiting for approval by the team lead. */
export const FRIDAY_RECORDS: DayRecord[] = [
  { emp: 'aylin', shift: 'S', in: '13:54', breakMin: 30, out: '22:06', via: 'Terminal' },
  { emp: 'piotr', shift: 'S', in: '13:58', breakMin: 30, out: '22:01', via: 'Terminal' },
  { emp: 'florian', shift: 'F', in: '05:52', breakMin: 30, out: '14:03', via: 'Terminal' },
  { emp: 'josef', shift: 'F', in: '05:57', breakMin: 0, out: '12:20', via: 'Vorgesetzte', note: 'keine Pause erfasst' },
  { emp: 'julia', shift: 'S', in: '14:02', breakMin: 30, out: '22:00', via: 'App' },
  { emp: 'lena', shift: 'F', in: '05:59', breakMin: 30, out: '14:00', via: 'Terminal' },
  { emp: 'jonas', shift: 'T', in: '06:48', breakMin: 45, out: '17:21', via: 'App', note: 'Stau A9, Rückkehr spät' },
  { emp: 'anna', shift: 'T', in: '06:55', breakMin: 30, out: '15:10', via: 'App' },
  { emp: 'daniel', shift: 'T', in: '06:51', breakMin: 30, out: '15:02', via: 'Terminal' },
  { emp: 'felix', shift: 'T', in: '06:50', breakMin: 30, out: '15:05', via: 'App' },
];
