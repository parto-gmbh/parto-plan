import { useEffect, useState } from 'react';
import { COMPANY, fmtTime } from './data';
import { ROLES, useRole } from './role';
import { useDemo } from './store';
import { Avatar, Icon, printPage, toast } from './components/ui';
import { PlanLockup, PlanMark } from './components/brand';
import Dashboard from './screens/Dashboard';
import Dienstplan from './screens/Dienstplan';
import Zeiten from './screens/Zeiten';
import Touren from './screens/Touren';
import Mitarbeiter from './screens/Mitarbeiter';
import Terminal from './screens/Terminal';
import Heute from './screens/Heute';
import Einrichtung from './screens/Einrichtung';
import Nachweise from './screens/Nachweise';

export type Route = 'uebersicht' | 'dienstplan' | 'zeiten' | 'touren' | 'mitarbeiter' | 'nachweise' | 'terminal' | 'app' | 'einrichtung';

interface NavItem {
  id: Route;
  label: string;
  icon: string;
  tag?: string;
}

const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: 'Betrieb',
    items: [
      { id: 'uebersicht', label: 'Übersicht', icon: 'home' },
      { id: 'dienstplan', label: 'Dienstplan', icon: 'grid' },
      { id: 'zeiten', label: 'Zeiterfassung', icon: 'clock' },
      { id: 'touren', label: 'Touren', icon: 'truck' },
    ],
  },
  {
    group: 'Stammdaten',
    items: [
      { id: 'mitarbeiter', label: 'Mitarbeiter', icon: 'users' },
      { id: 'nachweise', label: 'Nachweise', icon: 'cert' },
    ],
  },
  {
    group: 'Geräte',
    items: [
      { id: 'terminal', label: 'Terminal', icon: 'tablet' },
      { id: 'app', label: 'Mitarbeiter-App', icon: 'phone', tag: 'Add-on' },
    ],
  },
  { group: 'Verwaltung', items: [{ id: 'einrichtung', label: 'Einrichtung', icon: 'sparkle' }] },
];

const ALL = NAV.flatMap((g) => g.items);

function readRoute(): Route {
  const h = window.location.hash.replace(/^#\/?/, '') as Route;
  return ALL.some((n) => n.id === h) ? h : 'uebersicht';
}

export type Look = 'classic' | 'modern';

const LOOKS: { id: Look; label: string; hint: string; icon: string }[] = [
  { id: 'classic', label: 'Klassisch', hint: 'Menüband, Ordnerbaum, Statusleiste', icon: 'window' },
  { id: 'modern', label: 'Modern', hint: 'Seitenleiste und Karten', icon: 'card' },
];

const LOOK_KEY = 'parto-plan-look';

// Presentation switch between the classic desktop look (default) and the
// earlier modern look. Only the shell and styles change; demo data stays.
export function readLook(): Look {
  try {
    return localStorage.getItem(LOOK_KEY) === 'modern' ? 'modern' : 'classic';
  } catch {
    return 'classic';
  }
}

export function applyLook(look: Look) {
  document.documentElement.classList.toggle('look-classic', look === 'classic');
  document.documentElement.classList.toggle('look-modern', look === 'modern');
  try {
    localStorage.setItem(LOOK_KEY, look);
  } catch {
    /* storage unavailable: look still applies for this visit */
  }
}

export default function App() {
  const [route, setRoute] = useState<Route>(readRoute);
  const { now, reset } = useDemo();
  const { role, setRole } = useRole();
  const [menu, setMenu] = useState(false);
  const nav = NAV.map((g) => ({ ...g, items: g.items.filter((n) => role.routes.includes(n.id)) })).filter((g) => g.items.length);
  const allowed = role.routes.includes(route);
  const switchRole = (id: (typeof ROLES)[number]['id']) => {
    const next = ROLES.find((r) => r.id === id)!;
    setRole(id);
    setMenu(false);
    window.location.hash = next.start;
    toast(`Ansicht als ${next.label}: ${next.person}`);
  };

  useEffect(() => {
    const h = () => {
      setRoute(readRoute());
      document.querySelector('.content')?.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);

  const [look, setLookState] = useState<Look>(readLook);
  const setLook = (next: Look) => {
    setLookState(next);
    setMenu(false);
    toast(next === 'classic' ? 'Klassische Optik' : 'Moderne Optik');
  };
  useEffect(() => {
    applyLook(look);
  }, [look]);
  const [tab, setTab] = useState<'datei' | 'start' | 'ansicht' | 'hilfe'>('start');
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const doReset = () => {
    reset();
    toast('Demo zurückgesetzt');
  };
  const current = ALL.find((n) => n.id === route);

  const roleMenu = (
    <>
      <div className="role-backdrop" onClick={() => setMenu(false)} />
      <div className="role-menu" role="menu">
        <p className="role-menu-head">Demo: Ansicht als Rolle</p>
        {ROLES.map((r) => (
          <button key={r.id} role="menuitemradio" aria-checked={r.id === role.id} className={r.id === role.id ? 'active' : ''} onClick={() => switchRole(r.id)}>
            <Avatar name={r.person} size={26} />
            <span>
              <b>{r.label}</b>
              <small>
                {r.person} · {r.job}
              </small>
            </span>
            {r.id === role.id && <Icon name="check" size={14} />}
          </button>
        ))}
        <p className="role-menu-head">Demo: Optik</p>
        {LOOKS.map((l) => (
          <button key={l.id} role="menuitemradio" aria-checked={l.id === look} className={l.id === look ? 'active' : ''} onClick={() => setLook(l.id)}>
            <span className="look-ico"><Icon name={l.icon} size={16} /></span>
            <span>
              <b>{l.label}</b>
              <small>{l.hint}</small>
            </span>
            {l.id === look && <Icon name="check" size={14} />}
          </button>
        ))}
      </div>
    </>
  );
  const screen = (
    <>
      {!allowed && <NoAccess label={ALL.find((n) => n.id === route)?.label ?? route} />}
      {allowed && route === 'uebersicht' && <Dashboard />}
      {allowed && route === 'dienstplan' && <Dienstplan />}
      {allowed && route === 'zeiten' && <Zeiten />}
      {allowed && route === 'touren' && <Touren />}
      {allowed && route === 'mitarbeiter' && <Mitarbeiter />}
      {allowed && route === 'nachweise' && <Nachweise />}
      {allowed && route === 'terminal' && <Terminal />}
      {allowed && route === 'app' && <Heute />}
      {allowed && route === 'einrichtung' && <Einrichtung />}
    </>
  );

  if (look === 'modern') {
    return (
      <div className={`shell route-${route}`}>
        <header className="appbar no-print">
          <PlanLockup height={46} onDark />
          <span className="bar-company" title={COMPANY.site}>
            {COMPANY.short}
          </span>
          <label className="search">
            <Icon name="search" size={15} />
            <input placeholder="Mitarbeiter, Kunde oder Tour suchen" aria-label="Suche" onKeyDown={(e) => e.key === 'Enter' && toast('Suche ist im Prototyp nicht aktiv')} />
          </label>
          <span className="tb-date">
            <Icon name="calendar" size={15} /> Mo 30.11.2026 · <b>{fmtTime(now)}</b>
          </span>
          <button className="look-toggle" onClick={() => setLook('classic')} title="Zur klassischen Desktop-Optik wechseln">
            <Icon name="window" size={15} />
            <span>Klassische Optik</span>
          </button>
          <div className="role-switch">
            <button className="tb-user" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-haspopup="menu" title="Rolle wechseln">
              <Avatar name={role.person} size={28} />
              <span>
                <b>{role.person}</b>
                <small>{role.label}</small>
              </span>
              <Icon name="chevron" size={14} />
            </button>
            {menu && roleMenu}
          </div>
        </header>
        <aside className="sidebar no-print">
          <nav className="sb-nav" aria-label="Hauptnavigation">
            {nav.map((g) => (
              <div key={g.group} className="sb-group">
                <span className="sb-group-label">{g.group}</span>
                {g.items.map((n) => (
                  <a key={n.id} href={`#${n.id}`} className={route === n.id ? 'active' : ''} aria-current={route === n.id ? 'page' : undefined}>
                    <Icon name={n.icon} size={17} />
                    <span>{n.label}</span>
                    {n.tag && <span className="sb-tag">{n.tag}</span>}
                  </a>
                ))}
              </div>
            ))}
            {role.id !== 'mitarbeiter' && (
              <div className="sb-group sb-group-tail">
                {['Datenschutz', 'Schnittstellen', 'Einstellungen'].map((l) => (
                  <button key={l} className="sb-disabled" onClick={() => toast(`„${l}“ ist nicht Teil dieses Prototyps`)}>
                    <Icon name={l === 'Datenschutz' ? 'shield' : l === 'Schnittstellen' ? 'plug' : 'gear'} size={17} />
                    <span>{l}</span>
                  </button>
                ))}
              </div>
            )}
          </nav>
          <div className="sb-foot">
            <span>Prototyp mit Demodaten</span>
            <button onClick={doReset}>
              <Icon name="undo" size={14} /> Zurücksetzen
            </button>
          </div>
        </aside>

        <div className="workspace">
          <div className="role-bar no-print">
            <span className="role-bar-label">
              <Icon name="users" size={14} /> Ansicht als <b>{role.label}</b>
            </span>
            <span className="role-bar-text">
              <span>Sieht: {role.sees}</span>
              <span className="muted">Sieht nicht: {role.hidden}</span>
            </span>
            <span className="role-bar-pick">
              {ROLES.map((r) => (
                <button key={r.id} className={r.id === role.id ? 'active' : ''} onClick={() => switchRole(r.id)}>
                  {r.label}
                </button>
              ))}
            </span>
          </div>
          <main className="content">{screen}</main>
        </div>
      </div>
    );
  }

  return (
    <div className={`shell route-${route}`}>
      <header className="titlebar no-print">
        <span className="tl-app">
          <PlanMark size={24} onDark />
          <span className="tl-brand">
            parto <b>plan</b>
          </span>
          <span className="tl-title">
            {current?.label ?? 'Übersicht'} – {COMPANY.short}
          </span>
        </span>
        <label className="search">
          <Icon name="search" size={14} />
          <input placeholder="Suchen" aria-label="Suche" onKeyDown={(e) => e.key === 'Enter' && toast('Suche ist im Prototyp nicht aktiv')} />
        </label>
        <div className="role-switch">
          <button className="tb-user" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-haspopup="menu" title="Rolle wechseln">
            <Avatar name={role.person} size={22} />
            <span>
              <b>{role.person}</b>
              <small>{role.label}</small>
            </span>
            <Icon name="chevron" size={12} />
          </button>
          {menu && roleMenu}
        </div>
      </header>

      <nav className="menubar no-print" aria-label="Menü">
        {(
          [
            ['datei', 'Datei'],
            ['start', 'Start'],
            ['ansicht', 'Ansicht'],
            ['hilfe', 'Hilfe'],
          ] as const
        ).map(([id, l]) => (
          <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>
            {l}
          </button>
        ))}
      </nav>

      <div className="ribbon no-print" role="toolbar" aria-label="Menüband">
        {tab === 'start' &&
          nav.map((g) => (
            <div key={g.group} className="rb-group">
              <div className="rb-items">
                {g.items.map((n) => (
                  <a key={n.id} href={`#${n.id}`} className={`rb-btn ${route === n.id ? 'active' : ''}`}>
                    <Icon name={n.icon} size={22} />
                    <span>{n.label}</span>
                  </a>
                ))}
              </div>
              <span className="rb-label">{g.group}</span>
            </div>
          ))}
        {tab === 'ansicht' && (
          <div className="rb-group">
            <div className="rb-items">
              {ROLES.map((r) => (
                <button key={r.id} className={`rb-btn ${r.id === role.id ? 'active' : ''}`} onClick={() => switchRole(r.id)} title={`${r.person} · ${r.job}`}>
                  <Avatar name={r.person} size={22} />
                  <span>{r.label}</span>
                </button>
              ))}
            </div>
            <span className="rb-label">Ansicht als Rolle (Demo)</span>
          </div>
        )}
        {tab === 'ansicht' && (
          <div className="rb-group">
            <div className="rb-items">
              {LOOKS.map((l) => (
                <button key={l.id} className={`rb-btn ${l.id === look ? 'active' : ''}`} onClick={() => setLook(l.id)} title={l.hint}>
                  <Icon name={l.icon} size={22} />
                  <span>{l.label}</span>
                </button>
              ))}
            </div>
            <span className="rb-label">Optik (Demo)</span>
          </div>
        )}
        {tab === 'datei' && (
          <>
            <div className="rb-group">
              <div className="rb-items">
                <button className="rb-btn" onClick={printPage}>
                  <Icon name="print" size={22} />
                  <span>Drucken</span>
                </button>
              </div>
              <span className="rb-label">Ausgabe</span>
            </div>
            <div className="rb-group">
              <div className="rb-items">
                <button className="rb-btn" onClick={doReset}>
                  <Icon name="undo" size={22} />
                  <span>Demo zurücksetzen</span>
                </button>
              </div>
              <span className="rb-label">Demo</span>
            </div>
          </>
        )}
        {tab === 'hilfe' && (
          <div className="rb-group">
            <div className="rb-items">
              <button className="rb-btn" onClick={() => toast('Parto Plan · Prototyp mit Demodaten · Stand Dezember 2026')}>
                <Icon name="info" size={22} />
                <span>Info</span>
              </button>
            </div>
            <span className="rb-label">Hilfe</span>
          </div>
        )}
        <div className="rb-spacer" />
        <div className="rb-group rb-right">
          <div className="rb-items rb-stack">
            <button className="rb-btn rb-btn-small" onClick={() => setLook('modern')} title="Zur modernen Optik wechseln">
              <Icon name="card" size={16} />
              <span>Moderne Optik</span>
            </button>
            <button className="rb-btn rb-btn-small" onClick={doReset} title="Alle Demodaten auf den Ausgangsstand">
              <Icon name="undo" size={16} />
              <span>Demo zurücksetzen</span>
            </button>
          </div>
          <span className="rb-label">Demo</span>
        </div>
      </div>

      <div className="role-bar no-print" role="status">
        <Icon name="info" size={14} />
        <span>
          <b>Ansicht als {role.label}</b> ({role.person}). Sieht: {role.sees}. <span className="muted">Sieht nicht: {role.hidden}.</span>
        </span>
        <button className="rb-link" onClick={() => setTab('ansicht')}>
          Rolle wechseln
        </button>
      </div>

      <div className="body">
        <aside className="folders no-print" aria-label="Navigation">
          <div className="fd-root">
            <b>{COMPANY.short}</b>
            <small>{COMPANY.site}</small>
          </div>
          <nav className="fd-tree">
            {nav.map((g) => (
              <div key={g.group} className="fd-group">
                <button className="fd-head" onClick={() => setClosed({ ...closed, [g.group]: !closed[g.group] })} aria-expanded={!closed[g.group]}>
                  <Icon name="chevron" size={11} />
                  {g.group}
                </button>
                {!closed[g.group] &&
                  g.items.map((n) => (
                    <a key={n.id} href={`#${n.id}`} className={route === n.id ? 'active' : ''} aria-current={route === n.id ? 'page' : undefined}>
                      <Icon name={n.icon} size={15} />
                      <span>{n.label}</span>
                      {n.tag && <span className="sb-tag">{n.tag}</span>}
                    </a>
                  ))}
              </div>
            ))}
            {role.id !== 'mitarbeiter' && (
              <div className="fd-group">
                <span className="fd-head fd-static">
                  <Icon name="chevron" size={11} />
                  Weitere
                </span>
                {['Datenschutz', 'Schnittstellen', 'Einstellungen'].map((l) => (
                  <button key={l} className="sb-disabled" onClick={() => toast(`„${l}“ ist nicht Teil dieses Prototyps`)}>
                    <Icon name={l === 'Datenschutz' ? 'shield' : l === 'Schnittstellen' ? 'plug' : 'gear'} size={15} />
                    <span>{l}</span>
                  </button>
                ))}
              </div>
            )}
          </nav>
        </aside>
        <main className="content">
          {screen}
        </main>
      </div>

      <footer className="statusbar no-print">
        <span>Bereit</span>
        <span>
          Angemeldet: {role.person} ({role.label})
        </span>
        <span className="sbar-hide">{COMPANY.site}</span>
        <span className="sbar-push">Prototyp mit Demodaten · nichts wird gespeichert</span>
        <span>
          <Icon name="calendar" size={12} /> Mo 30.11.2026 · {fmtTime(now)}
        </span>
      </footer>
    </div>
  );
}

function NoAccess({ label }: { label: string }) {
  const { role } = useRole();
  return (
    <div className="page">
      <div className="no-access">
        <Icon name="shield" size={28} />
        <h1>Kein Zugriff auf „{label}“</h1>
        <p>
          Die Rolle <b>{role.label}</b> braucht diese Daten für ihre Arbeit nicht. Deshalb ist die Seite nicht freigegeben. Rechte vergibt der Administrator unter Einrichtung › Rollen.
        </p>
        <a className="btn" href={`#${role.start}`}>
          Zur Startseite der Rolle
        </a>
      </div>
    </div>
  );
}
