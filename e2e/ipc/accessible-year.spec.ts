import { expect, test } from "@playwright/test";

test("Describe los doce meses publicados y sus porcentajes para lectores de pantalla", async ({ page }) => {
  await page.route("**/api/dollar?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/uf?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/ipc?coverage=true", (route) => route.fulfill({ json: { firstYear: 2025, lastYear: 2025 } }));
  await page.route("**/api/ipc", (route) => route.fulfill({ json: [
    { indexDateString: "01-01-2025", value: "4.9", statusCode: "OK" },
    { indexDateString: "01-02-2025", value: "4.7", statusCode: "OK" },
    { indexDateString: "01-03-2025", value: "4.5", statusCode: "OK" },
    { indexDateString: "01-04-2025", value: "4.4", statusCode: "OK" },
    { indexDateString: "01-05-2025", value: "4.3", statusCode: "OK" },
    { indexDateString: "01-06-2025", value: "4.1", statusCode: "OK" },
    { indexDateString: "01-07-2025", value: "4", statusCode: "OK" },
    { indexDateString: "01-08-2025", value: "3.9", statusCode: "OK" },
    { indexDateString: "01-09-2025", value: "3.8", statusCode: "OK" },
    { indexDateString: "01-10-2025", value: "3.7", statusCode: "OK" },
    { indexDateString: "01-11-2025", value: "3.4", statusCode: "OK" },
    { indexDateString: "01-12-2025", value: "3.5", statusCode: "OK" },
  ] }));
  await page.goto("/");

  const chart = page.getByRole("region", { name: "IPC", exact: true }).getByRole("img", { name: /IPC en doce meses/ });
  await expect(chart).toHaveAccessibleName(/Noviembre: 3\.4 %.*Diciembre: 3\.5 %/);
  const description = await chart.getAttribute("aria-label");
  for (const observation of [
    "Enero: 4.9 %", "Febrero: 4.7 %", "Marzo: 4.5 %", "Abril: 4.4 %",
    "Mayo: 4.3 %", "Junio: 4.1 %", "Julio: 4 %", "Agosto: 3.9 %",
    "Septiembre: 3.8 %", "Octubre: 3.7 %", "Noviembre: 3.4 %", "Diciembre: 3.5 %",
  ]) {
    expect(description).toContain(observation);
  }
});
