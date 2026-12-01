import { expect, test } from "@playwright/test";

test("Muestra un mensaje cuando la consulta de IPC no devuelve datos", async ({ page }) => {
  let initialEmpty = true;
  await page.route("**/api/dollar?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/uf?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/ipc*", (route) => {
    const query = new URL(route.request().url()).searchParams;
    if (query.get("coverage") === "true") return route.fulfill({ json: { firstYear: 2017, lastYear: 2018 } });
    return route.fulfill({ json: initialEmpty || query.get("year") === "2017"
      ? [] : [{ indexDateString: "01-12-2018", value: "2.6", statusCode: "OK" }],
    });
  });
  await page.goto("/");
  const ipc = page.getByRole("region", { name: "IPC", exact: true });
  const chart = ipc.getByRole("img", { name: /IPC en doce meses/ });
  await expect(ipc.getByRole("status")).toHaveText("Sin datos de IPC para el año seleccionado.");
  await expect(chart).toHaveCount(0);

  initialEmpty = false;
  await page.reload();
  await expect(chart).toBeVisible();
  const selector = ipc.getByRole("combobox", { name: "Año IPC", exact: true });
  await selector.selectOption("2017");
  await expect(ipc.getByRole("status")).toHaveText("Sin datos de IPC para el año seleccionado.");
  await expect(chart).toHaveCount(0);
  await expect(ipc.getByRole("link", { name: /Banco Central de Chile/ })).toHaveCount(0);
  await selector.selectOption("2018");
  await expect(chart).toBeVisible();
  await expect(ipc.getByRole("status")).toHaveCount(0);
});
