import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test("Muestra meses abreviados en móvil y conserva sus nombres completos en el tooltip", async ({ page }) => {
  await page.route("**/api/dollar?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/uf?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/ipc?coverage=true", (route) => route.fulfill({ json: { firstYear: 2025, lastYear: 2025 } }));
  await page.route("**/api/ipc", (route) => route.fulfill({ json: [
    { indexDateString: "01-01-2025", value: "4.9", statusCode: "OK" },
    { indexDateString: "01-12-2025", value: "3.5", statusCode: "OK" },
  ] }));
  await page.goto("/");
  const chart = page.getByRole("region", { name: "IPC", exact: true }).getByRole("img", { name: /IPC en doce meses/ });
  const svg = chart.locator("svg");
  for (const month of ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]) {
    await expect(svg.getByText(month, { exact: true })).toBeVisible();
  }
  await chart.scrollIntoViewIfNeeded();
  const bounds = (await chart.boundingBox())!;
  for (const [month, expected] of [["Ene", "Enero: 4.9 %"], ["Dic", "Diciembre: 3.5 %"]]) {
    const label = (await svg.getByText(month, { exact: true }).boundingBox())!;
    await page.mouse.move(label.x + label.width / 2, bounds.y + bounds.height / 2);
    await expect(page.getByRole("tooltip")).toHaveText(expected);
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(svg.getByText("Enero", { exact: true })).toBeVisible();
  await expect(svg.getByText("Diciembre", { exact: true })).toBeVisible();
});
