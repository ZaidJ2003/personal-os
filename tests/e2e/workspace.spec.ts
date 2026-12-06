import { expect, test } from "@playwright/test";
import path from "node:path";

test("renders the workspace and connects to the API and database", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Today." })).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("API connected");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => window.innerWidth),
  );

  const screenshotDir = process.env.PERSONAL_OS_SCREENSHOT_DIR;
  if (screenshotDir) {
    await expect(page.getByRole("main")).toHaveCSS("opacity", "1");
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.screenshot({ path: path.join(screenshotDir, `today-${testInfo.project.name}.png`), scale: "css" });
    if (testInfo.project.name === "mobile") {
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await expect(page.getByRole("heading", { name: "Needs attention" })).toBeInViewport();
      await page.screenshot({ path: path.join(screenshotDir, "today-mobile-agenda.png"), scale: "css" });
      await page.evaluate(() => window.scrollTo(0, 0));
    }
  }

  const priority = page.getByRole("checkbox", { name: /outline portfolio/i });
  await priority.focus();
  await priority.press("Space");
  await expect(priority).toBeChecked();
  await expect(page.getByText("1 of 3 complete")).toBeVisible();

  await page.getByRole("link", { name: "Open calendar" }).click();
  await expect(page).toHaveURL("/calendar");
  await expect(page.getByText("Design check-in")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Calendar" })).toBeVisible();
  await page.getByRole("button", { name: "Use dark theme" }).click();
  await expect(page.getByRole("button", { name: "Use light theme" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Use light theme" })).toBeVisible();
  expect(errors).toEqual([]);
});
