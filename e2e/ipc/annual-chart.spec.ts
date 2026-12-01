import { expect, test } from "@playwright/test";

test("Muestra el gráfico anual del IPC y permite consultar mes y porcentaje", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-01-03T15:00:00Z"));
  await page.route("**/api/dollar?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/uf?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/ipc?coverage=true", (route) => route.fulfill({ json: { firstYear: 2025, lastYear: 2025 } }));
  await page.route("**/api/ipc", (route) => route.fulfill({ json: [
    { indexDateString: "01-01-2025", value: "4.9", statusCode: "OK" },
    { indexDateString: "01-12-2025", value: "3.5", statusCode: "OK" },
  ] }));
  await page.goto("/");
  const chart = page.getByRole("region", { name: "IPC", exact: true }).getByRole("img", { name: /IPC en doce meses/ });
  await expect(chart.locator("svg")).toBeVisible();
  for (const month of ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"]) {
    await expect(chart.locator("svg").getByText(month, { exact: true })).toBeVisible();
  }
  await chart.scrollIntoViewIfNeeded();
  const bounds = (await chart.boundingBox())!;
  for (const [month, expected] of [["Enero", "Enero: 4.9 %"], ["Diciembre", "Diciembre: 3.5 %"]]) {
    const label = (await chart.locator("svg").getByText(month, { exact: true }).boundingBox())!;
    await page.mouse.move(label.x + label.width / 2, bounds.y + bounds.height / 2);
    await expect(page.getByRole("tooltip")).toHaveText(expected);
  }
});
