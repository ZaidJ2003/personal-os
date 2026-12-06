import {
  Aperture, ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, Check, CircleAlert,
  Clock3, Flag, Inbox, Moon, Settings2, Sun, Target,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation } from "react-router";
import { Button } from "./components/ui/button";
import { dateLabel, demoDate, goals, inbox, priorities, schedule } from "./features/sample";
import { useSystemStatus } from "./features/system-status";

const navigation = [
  { to: "/", label: "Today", icon: Sun },
  { to: "/inbox", label: "Inbox", icon: Inbox },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/goals", label: "Goals", icon: Target },
  { to: "/settings", label: "Settings", icon: Settings2 },
] as const;

function storedTheme() {
  try {
    return localStorage.getItem("personal-os-theme") === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function App() {
  const { pathname } = useLocation();
  const reduceMotion = useReducedMotion();
  const mainRef = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);
  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);
  const [theme, setTheme] = useState<"light" | "dark">(storedTheme);
  const [completed, setCompleted] = useState<ReadonlySet<string>>(() => new Set());
  const status = useSystemStatus();
  const section = navigation.find((item) => item.to === pathname)?.label ?? "Today";
  const connection = status.isError ? "API offline" : status.data === "ready" ? "API connected" :
    status.data === "database-unavailable" ? "Database unavailable" : "Connecting";

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    try {
      localStorage.setItem("personal-os-theme", next);
    } catch {
      // Theme selection still works in memory when storage is unavailable.
    }
  }

  function togglePriority(id: string) {
    setCompleted((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="workspace" data-theme={theme}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <aside className="sidebar">
        <Link className="brand" to="/">
          <span className="brand-mark"><Aperture aria-hidden="true" size={23} /></span>
          <span className="brand-name">Personal OS<span>WORKSPACE</span></span>
        </Link>
        <nav aria-label="Workspace" className="navigation">
          {navigation.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end className="nav-item">
              <Icon aria-hidden="true" size={18} /><span>{label}</span>
              {to === "/inbox" && <span className="nav-count">{inbox.length}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="workspace-avatar" aria-hidden="true">D</span>
          <div><strong>Demo workspace</strong><span>Synthetic data</span></div>
        </div>
      </aside>
      <div className="workspace-main">
        <header className="topbar">
          <div className="breadcrumb">
            <Aperture size={19} aria-hidden="true" className="mobile-mark" />
            <span className="breadcrumb-parent">Workspace</span>
            <span className="mobile-workspace">Demo</span>
            <span className="breadcrumb-separator" aria-hidden="true">/</span>
            <strong>{section}</strong>
          </div>
          <div className="toolbar">
            <span className="connection" role="status" data-state={status.isError ? "offline" : status.data}>
              <i aria-hidden="true" />{connection}
            </span>
            <Button variant="ghost" className="icon-button" onClick={toggleTheme}
              aria-label={theme === "light" ? "Use dark theme" : "Use light theme"}>
              {theme === "light" ? <Moon aria-hidden="true" size={19} /> : <Sun aria-hidden="true" size={19} />}
            </Button>
          </div>
        </header>
        <motion.main ref={mainRef} id="main-content" tabIndex={-1} className="content"
          initial={reduceMotion ? false : { opacity: 0.88 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
          <Routes>
            <Route path="/" element={<Today completed={completed} togglePriority={togglePriority} />} />
            <Route path="/inbox" element={<Preview title="Inbox" description="Captured items waiting to be reviewed."
              items={inbox.map((item) => ({ ...item, meta: item.added }))} />} />
            <Route path="/calendar" element={<><PageHeading title="Calendar" description={dateLabel} /><Agenda /></>} />
            <Route path="/goals" element={<Preview title="Goals" description="Longer-term outcomes in this sample workspace."
              items={goals.map((item) => ({ ...item, meta: `Target ${item.target}` }))} />} />
            <Route path="/settings" element={
              <>
                <PageHeading title="Settings" description="Preferences for this browser." />
                <section className="panel settings-row">
                  <div><h2>Appearance</h2><p>Current theme: {theme}</p></div>
                  <Button variant="outline" onClick={toggleTheme}>Switch theme</Button>
                </section>
                <section className="panel settings-row">
                  <div><h2>System status</h2><p>{connection}</p></div>
                  <Button variant="outline" onClick={() => void status.refetch()} disabled={status.isFetching}>
                    {status.isFetching ? "Checking…" : "Check connection"}
                  </Button>
                </section>
              </>
            } />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </motion.main>
      </div>
    </div>
  );
}

function PageHeading({ title, description }: { title: string; description: string }) {
  return <div className="page-heading"><h1>{title}</h1><p>{description}</p></div>;
}

function Today({ completed, togglePriority }: {
  completed: ReadonlySet<string>;
  togglePriority: (id: string) => void;
}) {
  return (
    <>
      <div className="today-heading">
        <time className="date-label" dateTime={demoDate}><CalendarDays size={15} aria-hidden="true" />{dateLabel}</time>
        <h1>Today<span>.</span></h1>
        <p>Your priorities and commitments at a glance.</p>
      </div>
      <div className="today-grid">
        <div className="primary-column">
          <section className="focus-panel" aria-labelledby="focus-heading">
            <div className="focus-kicker"><Flag size={15} aria-hidden="true" /> DAILY FOCUS</div>
            <h2 id="focus-heading">Make progress<br className="focus-break" /> on what <em>matters.</em></h2>
            <p>Give your portfolio case study the first focused block of the day.</p>
            <a href="#priorities" className="focus-link">See priorities <ArrowDownRight size={16} aria-hidden="true" /></a>
          </section>
          <section className="panel priority-panel" id="priorities" aria-labelledby="priorities-heading">
            <div className="panel-header">
              <h2 id="priorities-heading">Priorities</h2>
              <span className="panel-meta" aria-live="polite">{completed.size} of {priorities.length} complete</span>
            </div>
            <ul className="priority-list">
              {priorities.map((item) => (
                <li key={item.id} className="priority-row">
                  <label className="priority-label">
                    <span className="check-wrap">
                      <input type="checkbox" checked={completed.has(item.id)} onChange={() => togglePriority(item.id)} />
                      <Check aria-hidden="true" size={13} />
                    </span>
                    <span><strong>{item.title}</strong><span className="priority-area"><i className={item.tone} />{item.area}</span></span>
                  </label>
                  <span className="duration"><Clock3 size={14} aria-hidden="true" />{item.time}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <div className="secondary-column">
          <Agenda showLink />
          <section className="panel attention-panel" aria-labelledby="attention-heading">
            <div className="attention-icon"><CircleAlert size={20} aria-hidden="true" /></div>
            <div>
              <h2 id="attention-heading">Needs attention</h2>
              <p>{inbox.length} items to review in your inbox.</p>
              <Link to="/inbox">Review inbox <ArrowRight size={15} aria-hidden="true" /></Link>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

function Agenda({ showLink = false }: { showLink?: boolean }) {
  return (
    <section className="panel agenda-panel" aria-labelledby="agenda-heading">
      <div className="panel-header">
        <div><h2 id="agenda-heading">Schedule</h2><p>{schedule.length} blocks planned</p></div>
        {showLink && <Link className="square-link" to="/calendar" aria-label="Open calendar">
          <ArrowUpRight size={19} aria-hidden="true" />
        </Link>}
      </div>
      <ol className="agenda-list">
        {schedule.map((item) => (
          <li key={item.start} className="agenda-row">
            <time dateTime={item.start}>{item.start}</time>
            <div className={`agenda-event ${item.tone}`}>
              <strong>{item.title}</strong><span>{item.detail} · ends {item.end}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Preview({ title, description, items }: {
  title: string;
  description: string;
  items: ReadonlyArray<{ title: string; note: string; meta: string }>;
}) {
  return (
    <>
      <PageHeading title={title} description={description} />
      <ul className="panel preview-list">
        {items.map((item) => <li key={item.title}><h2>{item.title}</h2><p>{item.note}</p><small>{item.meta}</small></li>)}
      </ul>
    </>
  );
}
