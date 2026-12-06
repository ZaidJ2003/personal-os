import { defineConfig, devices } from "@playwright/test";

const webPort = process.env.E2E_WEB_PORT ?? "4173";
const apiPort = process.env.E2E_API_PORT ?? "8000";
const baseURL = `http://127.0.0.1:${webPort}`;
const apiURL = `http://127.0.0.1:${apiPort}`;

export default defineConfig({
  testDir: "./tests/e2e",
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: { baseURL, trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["Pixel 7"], defaultBrowserType: "chromium" } },
  ],
  webServer: [
    {
      command: `cd apps/api && uv run --locked uvicorn app.main:create_app --factory --host 127.0.0.1 --port ${apiPort}`,
      env: { PERSONAL_OS_CORS_ORIGINS: JSON.stringify([baseURL]) },
      url: `${apiURL}/health`,
    },
    {
      command: `npm run build && npm run preview -w @personal-os/web -- --host 127.0.0.1 --port ${webPort} --strictPort`,
      env: { VITE_API_URL: apiURL, VITE_CLERK_PUBLISHABLE_KEY: "" },
      url: baseURL,
    },
  ],
});
