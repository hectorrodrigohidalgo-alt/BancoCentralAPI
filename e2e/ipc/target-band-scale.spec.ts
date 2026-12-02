import { expect, test } from "@playwright/test";

test("Muestra la banda completa de la meta aunque supere los valores observados", async ({ page }) => {
  await page.route("**/api/dollar?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/uf?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/ipc?coverage=true", (route) => route.fulfill({ json: { firstYear: 2002, lastYear: 2002 } }));
  await page.route("**/api/ipc", (route) => route.fulfill({ json: [
    { indexDateString: "01-01-2002", value: "2.8", statusCode: "OK" },
    { indexDateString: "01-10-2002", value: "3", statusCode: "OK" },
    { indexDateString: "01-11-2002", value: "3", statusCode: "OK" },
    { indexDateString: "01-12-2002", value: "2.8", statusCode: "OK" },
  ] }));
  await page.goto("/");

  const chart = page.getByRole("region", { name: "IPC", exact: true }).getByRole("img", { name: /IPC en doce meses/ });
  const svg = chart.locator("svg");
  await expect(svg.getByText("Meta de inflación: 2–4 % (vigencia continua)", { exact: true })).toBeVisible();
  await expect(svg.getByText("2", { exact: true })).toBeVisible();
  await expect(svg.getByText("4", { exact: true })).toBeVisible();
  await expect(chart).toHaveAccessibleName(/Octubre: 3 %; Noviembre: 3 %; Diciembre: 2\.8 %/);
});
