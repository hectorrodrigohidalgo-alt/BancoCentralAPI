import { expect, test } from "@playwright/test";

test("Ofrece los años de esa cobertura en el selector", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-01-03T15:00:00Z"));
  await page.route("**/api/dollar?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/uf?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/ipc", (route) => route.fulfill({ json: [
    { indexDateString: "01-12-2025", value: "3.5", statusCode: "OK" },
  ] }));
  await page.route("**/api/ipc?coverage=true", (route) => route.fulfill({
    json: { firstYear: 2023, lastYear: 2025 },
  }));
  await page.goto("/");

  const selector = page.getByRole("region", { name: "IPC", exact: true })
    .getByRole("combobox", { name: "Año IPC", exact: true });
  await expect(selector.getByRole("option")).toHaveText(["2025", "2024", "2023"]);
  await expect(selector).toHaveValue("2025");
});
