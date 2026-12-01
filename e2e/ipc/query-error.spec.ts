import { expect, test } from "@playwright/test";

test("Muestra un mensaje cuando falla la consulta de IPC", async ({ page }) => {
  let failure = "http";
  let initialFailure = true;
  await page.route("**/api/dollar?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/uf?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/ipc*", (route) => {
    const query = new URL(route.request().url()).searchParams;
    if (query.get("coverage") === "true") return route.fulfill({ json: { firstYear: 2017, lastYear: 2018 } });
    if (initialFailure || query.get("year") === "2017") return failure === "network"
      ? route.abort("failed") : route.fulfill({ status: 503, json: { error: "Detalle interno del proveedor" } });
    return route.fulfill({ json: [{ indexDateString: "01-12-2018", value: "2.6", statusCode: "OK" }] });
  });
  const ipc = page.getByRole("region", { name: "IPC", exact: true });
  const chart = ipc.getByRole("img", { name: /IPC en doce meses/ });
  for (const outcome of ["http", "network"]) {
    failure = outcome;
    initialFailure = true;
    await page.goto("/");
    await expect(ipc.getByRole("alert")).toHaveText("No fue posible consultar el IPC. Intenta nuevamente.");
    await expect(ipc.getByRole("status")).toHaveCount(0);
    await expect(chart).toHaveCount(0);
    initialFailure = false;
    await page.reload();
    await expect(chart).toBeVisible();
    const selector = ipc.getByRole("combobox", { name: "Año IPC", exact: true });
    await selector.selectOption("2017");
    await expect(ipc.getByRole("alert")).toHaveText("No fue posible consultar el IPC. Intenta nuevamente.");
    await expect(chart).toHaveCount(0);
    await expect(ipc.getByRole("status")).toHaveCount(0);
    await expect(ipc.getByRole("link", { name: /Banco Central de Chile/ })).toHaveCount(0);
    await selector.selectOption("2018");
    await expect(chart).toBeVisible();
    await expect(ipc.getByRole("alert")).toHaveCount(0);
  }
});
