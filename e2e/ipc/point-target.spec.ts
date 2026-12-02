import { expect, test } from "@playwright/test";

test("Representa una meta puntual como línea, con identificación y fuente", async ({ page }) => {
  await page.route("**/api/dollar?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/uf?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/ipc?coverage=true", (route) => route.fulfill({ json: { firstYear: 2018, lastYear: 2018 } }));
  await page.route("**/api/ipc", (route) => route.fulfill({ json: [
    { indexDateString: "01-01-2018", value: "2.2", statusCode: "OK" },
    { indexDateString: "01-12-2018", value: "2.6", statusCode: "OK" },
  ] }));
  await page.goto("/");

  const ipc = page.getByRole("region", { name: "IPC", exact: true });
  await expect(ipc.getByRole("combobox", { name: "Año IPC", exact: true })).toHaveValue("2018");
  const chart = ipc.getByRole("img", { name: /IPC en doce meses/ });
  await expect(chart.locator("svg").getByText("Meta de inflación: 3 %", { exact: true })).toBeVisible();
  await expect(ipc.getByRole("link", { name: "Banco Central de Chile — Memoria Anual 2018", exact: true }))
    .toHaveAttribute("href", "https://si2.bcentral.cl/public/publicaciones_digitales/memoriaanual2018/4-politica-monetaria/");
});
