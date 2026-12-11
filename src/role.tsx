import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Route } from './App';

// Demo roles for presentations. Every role sees only what it needs (data minimisation),
// so switching roles shows how navigation and data access change.
export type RoleId = 'teamleitung' | 'disposition' | 'personal' | 'admin' | 'mitarbeiter';

export interface RoleDef {
  id: RoleId;
  label: string;
  person: string;
  job: string;
  start: Route;
  routes: Route[];
  planEdit: boolean;
  privateData: boolean;
  sees: string;
  hidden: string;
}

export const ROLES: RoleDef[] = [
  {
    id: 'teamleitung',
    label: 'Teamleitung',
    person: 'Andrea Lechner',
    job: 'Teamleitung Lager und Touren',
    start: 'uebersicht',
    routes: ['uebersicht', 'dienstplan', 'zeiten', 'touren', 'mitarbeiter', 'nachweise', 'terminal', 'app'],
    planEdit: true,
    privateData: false,
    sees: 'Dienstplan bearbeiten und veröffentlichen, Arbeitszeiten des Teams, Touren, Urlaubsanträge, Nachweise',
    hidden: 'private Angaben, Einstellungen',
  },
  {
    id: 'disposition',
    label: 'Disposition',
    person: 'Markus Seidl',
    job: 'Disposition Touren',
    start: 'touren',
    routes: ['uebersicht', 'touren', 'dienstplan', 'nachweise'],
    planEdit: false,
    privateData: false,
    sees: 'Touren und Meldungen von heute, Dienstplan und Fahrerlaubnisse nur lesen',
    hidden: 'Arbeitszeiten, Mitarbeiterakte, Einstellungen',
  },
  {
    id: 'personal',
    label: 'Personal',
    person: 'Sabine Kerschl',
    job: 'Personalabteilung',
    start: 'mitarbeiter',
    routes: ['uebersicht', 'dienstplan', 'zeiten', 'mitarbeiter', 'nachweise'],
    planEdit: false,
    privateData: true,
    sees: 'Arbeitszeiten aller, Abwesenheiten mit Art, Nachweise, private Angaben (jeder Zugriff protokolliert)',
    hidden: 'Touren, Dienstplan bearbeiten, Einstellungen',
  },
  {
    id: 'admin',
    label: 'Administrator',
    person: 'Thomas Reiter',
    job: 'IT und Verwaltung',
    start: 'einrichtung',
    routes: ['einrichtung', 'mitarbeiter', 'nachweise', 'terminal'],
    planEdit: false,
    privateData: false,
    sees: 'Einrichtung, Rollen, Geräte, Stammdaten, Nachweistypen (ohne Personendaten)',
    hidden: 'Arbeitszeiten, Dienstplan, Touren, private Angaben',
  },
  {
    id: 'mitarbeiter',
    label: 'Mitarbeiter',
    person: 'Jonas Weber',
    job: 'Fahrer',
    start: 'app',
    routes: ['app', 'terminal'],
    planEdit: false,
    privateData: false,
    sees: 'eigene Dienste, eigene Zeiten, eigene Tour, eigene Nachweise',
    hidden: 'Daten anderer Mitarbeiter, Verwaltung',
  },
];

const RoleCtx = createContext<{ role: RoleDef; setRole: (id: RoleId) => void } | null>(null);

export function RoleProvider({ children }: { children: ReactNode }) {
  const [id, setId] = useState<RoleId>('teamleitung');
  const role = ROLES.find((r) => r.id === id)!;
  return <RoleCtx.Provider value={{ role, setRole: setId }}>{children}</RoleCtx.Provider>;
}

export function useRole() {
  const c = useContext(RoleCtx);
  if (!c) throw new Error('useRole outside RoleProvider');
  return c;
}
