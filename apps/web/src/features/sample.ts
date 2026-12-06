// The demo date keeps schedule, deadlines and public screenshots consistent.
export const demoDate = "2026-05-18";
export const dateLabel = "Monday, May 18";

export const priorities = [
  { id: "portfolio", title: "Outline portfolio case study", area: "Career", time: "45 min", tone: "green" },
  { id: "architecture", title: "Read system design notes", area: "Learning", time: "30 min", tone: "violet" },
  { id: "walk", title: "Go for an afternoon walk", area: "Wellbeing", time: "25 min", tone: "amber" },
] as const;

export const schedule = [
  { start: "09:00", end: "10:30", title: "Deep work", detail: "Portfolio case study", tone: "green" },
  { start: "11:00", end: "11:30", title: "Design check-in", detail: "Studio", tone: "violet" },
  { start: "13:00", end: "13:45", title: "Lunch break", detail: "Personal", tone: "amber" },
  { start: "15:00", end: "15:30", title: "Reading block", detail: "Learning", tone: "neutral" },
] as const;

export const inbox = [
  { title: "Review reading list", note: "Decide what to read next.", added: "Captured May 16" },
  { title: "Look up neighborhood walking routes", note: "Find a few options for after work.", added: "Captured May 17" },
] as const;

export const goals = [
  { title: "Publish a portfolio case study", note: "Document a project from problem to outcome.", target: "June 30" },
  { title: "Build a consistent reading habit", note: "Set aside three reading blocks each week.", target: "July 31" },
] as const;
