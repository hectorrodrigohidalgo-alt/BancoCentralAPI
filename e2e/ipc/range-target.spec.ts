import { expect, test } from "@playwright/test";

test("Representa una meta de rango como banda y la distingue de una tolerancia", async ({ page }) => {
  await page.route("**/api/dollar?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/uf?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/ipc*", (route) => {
    const query = new URL(route.request().url()).searchParams;
    if (query.get("coverage") === "true") return route.fulfill({ json: { firstYear: 1991, lastYear: 2018 } });
    return route.fulfill({ json: query.get("year") === "2018"
      ? [{ indexDateString: "01-12-2018", value: "2.6", statusCode: "OK" }]
      : [{ indexDateString: "01-12-1991", value: "18.7", statusCode: "OK" }],
    });
  });
  await page.goto("/");

  const ipc = page.getByRole("region", { name: "IPC", exact: true });
  const svg = ipc.getByRole("img", { name: /IPC en doce meses/ }).locator("svg");
  await expect(svg.getByText("Meta de inflación: 15–20 % (diciembre 1991)", { exact: true })).toBeVisible();
  await expect(ipc.getByRole("link", { name: "Banco Central de Chile — Economía Chilena, diciembre 2008, cuadro 2", exact: true }))
    .toHaveAttribute("href", "https://www.bcentral.cl/documents/33528/133333/bcch_archivo_104215_es.pdf#page=38");
  await ipc.getByRole("combobox", { name: "Año IPC", exact: true }).selectOption("2018");
  await expect(svg.getByText("Meta de inflación: 3 %", { exact: true })).toBeVisible();
  await expect(svg.getByText(/15–20|2–4/)).toHaveCount(0);
});
