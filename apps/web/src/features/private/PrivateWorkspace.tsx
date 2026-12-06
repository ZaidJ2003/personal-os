import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Aperture, ArrowRight, Check, Inbox, Pencil, Plus, Sun } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation } from "react-router";
import { Button } from "../../components/ui/button";
import { createTask, listTasks, localDate, updateTask, voiceEnabled, type GetToken, type Task, type TaskPatch } from "./client";
import { VoiceCapture } from "./VoiceCapture";

const workspaceTasks = ["workspace-tasks"];

export function PrivateWorkspace({ getToken, account }: { getToken: GetToken; account: ReactNode }) {
  const { pathname } = useLocation();
  const [online, setOnline] = useState(() => navigator.onLine);
  const [now, setNow] = useState(() => new Date());
  const [title, setTitle] = useState("");
  const [problem, setProblem] = useState("");
  const pendingCapture = useRef<{ id: string; title: string; planned_for: string | null } | null>(null);
  const captureInput = useRef<HTMLInputElement>(null);
  const client = useQueryClient();
  const today = localDate(now);
  const isToday = pathname === "/";

  useEffect(() => {
    function updateOnline() { setOnline(navigator.onLine); }
    function updateDate() { setNow(new Date()); }
    const clock = window.setInterval(updateDate, 60_000);
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    window.addEventListener("focus", updateDate);
    return () => {
      window.clearInterval(clock);
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
      window.removeEventListener("focus", updateDate);
    };
  }, []);

  const tasks = useQuery({
    queryKey: workspaceTasks,
    queryFn: ({ signal }) => listTasks(getToken, signal),
    retry: false,
  });
  const voice = useQuery({
    queryKey: ["workspace-voice"],
    queryFn: ({ signal }) => voiceEnabled(getToken, signal),
    retry: false,
    staleTime: 60_000,
  });
  const save = useMutation({
    mutationFn: (task: NonNullable<typeof pendingCapture.current>) => createTask(getToken, task),
    onSuccess: () => {
      pendingCapture.current = null;
      setTitle("");
      void client.invalidateQueries({ queryKey: workspaceTasks });
    },
    onError: (error) => setProblem(error.message),
  });
  const edit = useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: TaskPatch }) => updateTask(getToken, id, changes),
    onSuccess: () => { void client.invalidateQueries({ queryKey: workspaceTasks }); },
    onError: (error) => setProblem(error.message),
  });

  function capture(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const taskTitle = title.trim();
    if (!taskTitle || save.isPending || !online) return;
    setProblem("");
    const planned_for = isToday ? today : null;
    const previous = pendingCapture.current;
    const id = previous?.title === taskTitle && previous.planned_for === planned_for
      ? previous.id : crypto.randomUUID();
    pendingCapture.current = { id, title: taskTitle, planned_for };
    save.mutate(pendingCapture.current);
  }

  function changeTask(task: Task, changes: TaskPatch) {
    setProblem("");
    return edit.mutateAsync({ id: task.id, changes });
  }

  const visible = (tasks.data ?? []).filter((task) => isToday
    ? task.planned_for === today
    : !task.planned_for || (task.planned_for < today && !task.completed));
  const remaining = visible.filter((task) => !task.completed).length;
  const ordered = [...visible.filter((task) => !task.completed), ...visible.filter((task) => task.completed)];

  return (
    <div className="workspace private-workspace">
      <a className="skip-link" href="#private-content">Skip to content</a>
      <aside className="sidebar">
        <Link className="brand" to="/">
          <span className="brand-mark"><Aperture size={23} aria-hidden="true" /></span>
          <span className="brand-name">Personal OS</span>
        </Link>
        <nav className="navigation" aria-label="Workspace">
          <NavLink end to="/" className="nav-item"><Sun size={18} aria-hidden="true" />Today</NavLink>
          <NavLink to="/inbox" className="nav-item"><Inbox size={18} aria-hidden="true" />Inbox</NavLink>
        </nav>
      </aside>
      <div className="workspace-main">
        <header className="topbar">
          <div className="breadcrumb"><Aperture size={19} className="mobile-mark" aria-hidden="true" />Personal OS</div>
          <div className="toolbar">{account}</div>
        </header>
        <main id="private-content" className="content private-content" tabIndex={-1}>
          <Routes>
            <Route path="/" element={null} />
            <Route path="/inbox" element={null} />
            <Route path="*" element={<Navigate replace to="/" />} />
          </Routes>
          <div className="today-heading">
            {isToday && <time className="date-label" dateTime={today}>
              <Sun size={16} aria-hidden="true" />
              {new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(now)}
            </time>}
            <h1>{isToday ? "Today" : "Inbox"}<span>.</span></h1>
            <p>{isToday ? "Make a plan you can finish." : "Capture now. Decide when to do it later."}</p>
          </div>
          {!online && <p className="capture-alert" role="status">You’re offline. Reconnect to save changes.</p>}
          <section className="capture-panel" aria-labelledby="capture-heading">
            <h2 id="capture-heading">{isToday ? "Add to Today" : "Capture a task"}</h2>
            <form className="capture-form" onSubmit={capture}>
              <label className="sr-only" htmlFor="task-title">Task title</label>
              <input id="task-title" ref={captureInput} placeholder="What needs doing?" value={title} required
                maxLength={240} onChange={(event) => setTitle(event.target.value)} disabled={save.isPending} />
              <Button type="submit" disabled={!online || save.isPending || !title.trim()}>
                <Plus size={17} aria-hidden="true" />{save.isPending ? "Saving…" : "Add task"}
              </Button>
            </form>
            {online && voice.data && <VoiceCapture getToken={getToken} onTranscript={(text) => {
              setTitle(text.slice(0, 240));
              captureInput.current?.focus();
            }} />}
          </section>
          {problem && <p className="capture-alert" role="alert">{problem}</p>}
          <section className="panel private-task-panel" aria-labelledby="tasks-heading">
            <div className="panel-header">
              <div><h2 id="tasks-heading">{isToday ? "Your plan" : "Inbox tasks"}</h2>
                {!tasks.isPending && !tasks.isError && <p aria-live="polite">{remaining} open</p>}
              </div>
              {isToday && <Link className="private-inbox-link" to="/inbox">Open inbox <ArrowRight size={15} aria-hidden="true" /></Link>}
            </div>
            {tasks.isPending && <p className="task-empty" role="status">{online ? "Loading tasks…" : "Reconnect to load your tasks."}</p>}
            {tasks.isError && <div className="task-empty"><p role="alert">{tasks.error.message}</p>
              <Button variant="outline" onClick={() => void tasks.refetch()}>Retry</Button>
            </div>}
            {!tasks.isPending && !tasks.isError && !visible.length && <p className="task-empty">
              {isToday ? "Add a task here or pick one from your inbox." : "Your inbox is clear."}
            </p>}
            <ul className="private-task-list">
              {ordered.map((task) => <TaskRow key={task.id} task={task} today={today}
                inToday={isToday} disabled={!online || edit.isPending} change={changeTask} />)}
            </ul>
          </section>
        </main>
      </div>
    </div>
  );
}

function TaskRow({ task, today, inToday, disabled, change }: {
  task: Task;
  today: string;
  inToday: boolean;
  disabled: boolean;
  change: (task: Task, changes: TaskPatch) => Promise<Task>;
}) {
  const [edited, setEdited] = useState<string | null>(null);
  const title = task.title;
  const patch = (changes: TaskPatch) => { void change(task, changes).catch(() => undefined); };

  return (
    <li className="private-task">
      <div className="private-task-main">
        <label className="private-check">
          <span className="check-wrap">
            <input type="checkbox" checked={task.completed} disabled={disabled}
              aria-label={`Mark ${title} ${task.completed ? "open" : "complete"}`}
              onChange={(event) => patch({ completed: event.target.checked })} />
            <Check size={13} aria-hidden="true" />
          </span>
          <span className={task.completed ? "task-done" : ""}>{title}</span>
        </label>
        <Button variant="ghost" className="task-edit" disabled={disabled} aria-label={`Edit ${title}`}
          onClick={() => setEdited(title)}><Pencil size={16} aria-hidden="true" /></Button>
      </div>
      {edited !== null ? <form className="task-edit-form" onSubmit={(event) => {
        event.preventDefault();
        if (!edited.trim() || disabled) return;
        void change(task, { title: edited.trim() }).then(() => setEdited(null)).catch(() => undefined);
      }}>
        <input aria-label="Edit task title" value={edited} maxLength={240} autoFocus
          onChange={(event) => setEdited(event.target.value)} />
        <Button type="submit" variant="outline" disabled={disabled || !edited.trim()}>Save</Button>
        <Button variant="ghost" onClick={() => setEdited(null)}>Cancel</Button>
      </form> : <Button className="task-move" variant="ghost" disabled={disabled}
        onClick={() => patch({ planned_for: inToday ? null : today })}>
        {inToday ? "Move to inbox" : "Plan for Today"}
      </Button>}
    </li>
  );
}
