import { expect, test } from "@playwright/test";

test("Informa una meta sin documentación sin sustituirla por 3 %", async ({ page }) => {
  await page.route("**/api/dollar?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/uf?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/ipc*", (route) => {
    const query = new URL(route.request().url()).searchParams;
    if (query.get("coverage") === "true") return route.fulfill({ json: { firstYear: 1980, lastYear: 2018 } });
    return route.fulfill({ json: query.get("year") === "1980"
      ? [{ indexDateString: "01-12-1980", value: "31.2", statusCode: "OK" }]
      : [{ indexDateString: "01-12-2018", value: "2.6", statusCode: "OK" }],
    });
  });
  await page.goto("/");
  const ipc = page.getByRole("region", { name: "IPC", exact: true });
  const selector = ipc.getByRole("combobox", { name: "Año IPC", exact: true });
  const chart = ipc.getByRole("img", { name: /IPC en doce meses/ });
  await expect(chart.locator("svg").getByText("Meta de inflación: 3 %", { exact: true })).toBeVisible();

  await selector.selectOption("1980");
  await expect(chart).toHaveAttribute("aria-label", /31\.2/);
  await expect(ipc.getByRole("status")).toHaveText("No hay una meta de inflación documentada para 1980 en este sitio.");
  await expect(chart.locator("svg").getByText(/Meta de inflación:/)).toHaveCount(0);
  await expect(ipc.getByRole("link", { name: /Banco Central de Chile/ })).toHaveCount(0);
  await selector.selectOption("2018");
  await expect(chart.locator("svg").getByText("Meta de inflación: 3 %", { exact: true })).toBeVisible();
  await expect(ipc.getByRole("status")).toHaveCount(0);
});
