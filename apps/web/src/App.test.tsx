import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

function renderWorkspace(path = "/") {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[path]}><App /></MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("synthetic workspace", () => {
  it("updates the priority count and keeps it while navigating", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    renderWorkspace();
    const priority = screen.getByRole("checkbox", { name: /outline portfolio/i });
    fireEvent.click(priority);
    expect(priority).toBeChecked();
    expect(screen.getByText("1 of 3 complete")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("link", { name: "Review inbox" }));
    expect(screen.getByRole("heading", { level: 1, name: "Inbox" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: "Today" }));
    expect(screen.getByRole("checkbox", { name: /outline portfolio/i })).toBeChecked();
    expect(await screen.findByText("API offline")).toBeInTheDocument();
  });

  it("distinguishes reachable API from unavailable database", async () => {
    const fetchStub = vi.fn()
      .mockResolvedValueOnce(Response.json({ status: "ok" }))
      .mockResolvedValueOnce(Response.json({ status: "unavailable" }, { status: 503 }));
    vi.stubGlobal("fetch", fetchStub);
    renderWorkspace();
    expect(await screen.findByText("Database unavailable")).toBeInTheDocument();
    expect(fetchStub.mock.calls.map(([request]) => new URL((request as Request).url).pathname))
      .toEqual(["/health", "/ready"]);
  });

  it("loads and changes the saved theme from settings", () => {
    localStorage.setItem("personal-os-theme", "dark");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    renderWorkspace("/settings");
    expect(screen.getByText("Current theme: dark")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Switch theme" }));
    expect(screen.getByText("Current theme: light")).toBeInTheDocument();
    expect(localStorage.getItem("personal-os-theme")).toBe("light");
  });
});
