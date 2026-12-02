import { expect, test } from "@playwright/test";

test("Selecciona inicialmente el último año con datos disponibles", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-01-03T15:00:00Z"));
  await page.route("**/api/dollar?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/uf?*", (route) => route.fulfill({ json: [] }));

  for (const [date, expectedYear] of [["01-12-2025", "2025"], ["01-12-2024", "2024"]]) {
    await page.route("**/api/ipc", (route) => route.fulfill({ json: [
      { indexDateString: date, value: "3.5", statusCode: "OK" },
    ] }));
    await page.goto("/");

    const ipc = page.getByRole("region", { name: "IPC", exact: true });
    await expect(ipc.getByRole("combobox", { name: "Año IPC", exact: true })).toHaveValue(expectedYear);
    await page.unroute("**/api/ipc");
  }
});
