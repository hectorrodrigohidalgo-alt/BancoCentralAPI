import { expect, test } from "@playwright/test";

test("Muestra únicamente los meses publicados sin rellenar faltantes", async ({ page }) => {
  await page.route("**/api/dollar?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/uf?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/ipc?coverage=true", (route) => route.fulfill({ json: { firstYear: 2025, lastYear: 2025 } }));
  await page.route("**/api/ipc", (route) => route.fulfill({ json: [
    { indexDateString: "01-01-2025", value: "-0.4", statusCode: "OK" },
    { indexDateString: "01-03-2025", value: "0", statusCode: "OK" },
  ] }));
  await page.goto("/");

  const chart = page.getByRole("region", { name: "IPC", exact: true }).getByRole("img", { name: /IPC en doce meses/ });
  await expect(chart).toHaveAttribute("aria-label", /Enero.*-0\.4.*Marzo.*0/);
  await expect(chart).not.toHaveAttribute("aria-label", /Febrero|Abril|Mayo|Junio|Julio|Agosto|Septiembre|Octubre|Noviembre|Diciembre/);
  await chart.scrollIntoViewIfNeeded();
  const bounds = (await chart.boundingBox())!;
  for (const [month, tooltip] of [["Enero", "Enero: -0.4 %"], ["Marzo", "Marzo: 0 %"]]) {
    const label = (await chart.locator("svg").getByText(month, { exact: true }).boundingBox())!;
    await page.mouse.move(label.x + label.width / 2, bounds.y + bounds.height / 2);
    await expect(page.getByRole("tooltip")).toHaveText(tooltip);
  }
});
