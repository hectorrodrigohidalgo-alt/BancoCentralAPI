import { expect, test, type Route } from "@playwright/test";

test("Mantiene los datos del último año seleccionado cuando las respuestas llegan fuera de orden", async ({ page }) => {
  let captureOldResponse!: (route: Route) => void;
  const delayed = new Promise<Route>((resolve) => { captureOldResponse = resolve; });
  await page.route("**/api/dollar?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/uf?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/ipc*", (route) => {
    const query = new URL(route.request().url()).searchParams;
    if (query.get("coverage") === "true") return route.fulfill({ json: { firstYear: 1991, lastYear: 1995 } });
    if (query.get("year") === "1991") return captureOldResponse(route);
    return route.fulfill({ json: [{ indexDateString: "01-12-1995", value: "8.2", statusCode: "OK" }] });
  });
  await page.goto("/");
  const ipc = page.getByRole("region", { name: "IPC", exact: true });
  const selector = ipc.getByRole("combobox", { name: "Año IPC", exact: true });
  const chart = ipc.getByRole("img", { name: /IPC en doce meses/ });
  await expect(chart).toHaveAccessibleName(/Diciembre: 8\.2 %/);
  await selector.selectOption("1991");
  const oldRequest = await delayed;
  const latestResponse = page.waitForResponse("**/api/ipc?year=1995");
  await selector.selectOption("1995");
  await (await latestResponse).finished();
  await expect(chart).toHaveAccessibleName(/Diciembre: 8\.2 %/);
  const oldResponse = page.waitForResponse("**/api/ipc?year=1991");
  await oldRequest.fulfill({ json: [{ indexDateString: "01-12-1991", value: "18.7", statusCode: "OK" }] });
  await (await oldResponse).finished();
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await expect(selector).toHaveValue("1995");
  await expect(chart).toHaveAccessibleName(/Diciembre: 8\.2 %/);
  await expect(chart.locator("svg").getByText("Meta de inflación: 8 % (diciembre 1995)", { exact: true })).toBeVisible();
  await selector.selectOption("1991");
  await expect(chart).toHaveCount(0);
});
