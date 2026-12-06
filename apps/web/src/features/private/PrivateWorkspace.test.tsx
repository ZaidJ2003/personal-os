import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { localDate, type Task } from "./client";
import { PrivateWorkspace } from "./PrivateWorkspace";

afterEach(() => vi.unstubAllGlobals());

it("captures a task into the inbox, plans it for Today, and can complete it there", async () => {
  let task: Task | undefined;
  vi.stubGlobal("fetch", vi.fn(async (request: Request) => {
    expect(request.headers.get("Authorization")).toBe("Bearer session-token");
    const path = new URL(request.url).pathname;
    if (path === "/voice/status") return Response.json({ enabled: false });
    if (request.method === "POST") {
      const input = await request.json() as Omit<Task, "completed">;
      task = { ...input, completed: false };
      return Response.json(task);
    }
    if (request.method === "PATCH" && task) {
      const change = await request.json() as Partial<Task>;
      task = { ...task, ...change };
      return Response.json(task);
    }
    return Response.json(task ? [task] : []);
  }));
  render(<QueryClientProvider client={new QueryClient()}>
    <MemoryRouter initialEntries={["/inbox"]}>
      <PrivateWorkspace getToken={() => Promise.resolve("session-token")} account={null} />
    </MemoryRouter>
  </QueryClientProvider>);

  const title = screen.getByRole("textbox", { name: "Task title" });
  fireEvent.change(title, { target: { value: "Pack a notebook" } });
  fireEvent.click(screen.getByRole("button", { name: "Add task" }));
  expect(await screen.findByRole("checkbox", { name: "Mark Pack a notebook complete" })).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Plan for Today" }));
  expect(await screen.findByText("Your inbox is clear.")).toBeInTheDocument();
  expect(task?.planned_for).toBe(localDate(new Date()));

  fireEvent.click(screen.getByRole("link", { name: "Today" }));
  const saved = await screen.findByRole("checkbox", { name: "Mark Pack a notebook complete" });
  fireEvent.click(saved);
  expect(await screen.findByRole("checkbox", { name: "Mark Pack a notebook open" })).toBeChecked();
});
