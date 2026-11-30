import { expect, test } from "@playwright/test";

for (const data of [[], null]) {
  test(`Dólar sin datos con aviso UF y respuesta ${JSON.stringify(data)}`, async ({ page }) => {
    // Simulamos una consulta exitosa sin observaciones para no depender del servicio real.
    await page.clock.setFixedTime(new Date("2026-11-11T15:00:00Z"));
    await page.route("**/api/uf?*", (route) => route.fulfill({ json: [] }));
    await page.route("**/api/dollar?*", (route) => route.fulfill({ contentType: "application/json", body: JSON.stringify(data) }));
    await page.goto("/");
    await expect(page.getByRole("region", { name: "UF de hoy", exact: true }).getByRole("alert")).toHaveText("Sin datos de UF para hoy.");
    const form = page.locator("form").filter({ has: page.getByLabel("Activar comparación", { exact: true }) });

    // Al terminar la carga debe verse el mensaje, sin un gráfico vacío que pueda confundir.
    await expect(form.getByText("Sin datos para el período seleccionado.", { exact: true })).toBeVisible();
    await expect(form.getByRole("status")).toHaveCount(0);
    await expect(form.getByRole("img", { name: /Dólar observado/ })).toHaveCount(0);

    // Una consulta válida debe limpiar el error de validación y volver a aceptar una respuesta vacía.
    await page.getByLabel("Fecha inicial").fill("2026-11-10");
    await page.getByLabel("Fecha final").fill("2026-11-02");
    await page.getByRole("button", { name: "Consultar", exact: true }).click();
    await expect(form.getByRole("alert")).toBeVisible();
    await page.getByLabel("Fecha final").fill("2026-11-10");
    await page.getByRole("button", { name: "Consultar", exact: true }).click();
    await expect(form.getByText("Sin datos para el período seleccionado.", { exact: true })).toBeVisible();
    await expect(form.getByRole("alert")).toHaveCount(0);
    await expect(form.getByRole("status")).toHaveCount(0);
    await expect(form.getByRole("img", { name: /Dólar observado/ })).toHaveCount(0);
  });
}
