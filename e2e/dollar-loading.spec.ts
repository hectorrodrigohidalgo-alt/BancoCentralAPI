import { expect, test } from "@playwright/test";

test("Carga del dólar con UF pendiente", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-11-11T15:00:00Z"));
  let releaseUf!: () => void;
  const pendingUf = new Promise<void>((resolve) => { releaseUf = resolve; });
  await page.route("**/api/uf?*", async (route) => {
    await pendingUf;
    await route.fulfill({ json: [] });
  });
  const ufStatus = page.getByRole("region", { name: "UF de hoy", exact: true }).getByRole("status");
  let release!: () => void;
  let pending = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/api/dollar?*", async (route) => {
    await pending;
    await route.fulfill({ json: [] });
  });
  const status = page.locator("form").filter({ has: page.getByLabel("Activar comparación", { exact: true }) }).getByRole("status");

  try {
    await page.goto("/");
    await expect(ufStatus).toHaveText("Cargando…");
    await expect(status).toHaveText("Cargando…");
    release();
    await expect(status).toHaveCount(0);
    await expect(ufStatus).toHaveText("Cargando…");

    pending = new Promise<void>((resolve) => { release = resolve; });
    await page.getByLabel("Fecha inicial").fill("2026-11-10");
    await page.getByLabel("Fecha final").fill("2026-11-10");
    await page.getByRole("button", { name: "Consultar", exact: true }).click();
    await expect(status).toHaveText("Cargando…");
    release();
    await expect(status).toHaveCount(0);
    await expect(ufStatus).toHaveText("Cargando…");
  } finally {
    release();
    releaseUf();
  }
});
