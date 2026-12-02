import { expect, test } from "@playwright/test";

test("Actualiza las observaciones del gráfico al cambiar de año", async ({ page }) => {
  await page.route("**/api/dollar?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/uf?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/ipc*", (route) => {
    const query = new URL(route.request().url()).searchParams;
    if (query.get("coverage") === "true") return route.fulfill({ json: { firstYear: 2024, lastYear: 2025 } });
    return route.fulfill({ json: query.get("year") === "2024"
      ? [{ indexDateString: "01-01-2024", value: "3.8", statusCode: "OK" }]
      : [{ indexDateString: "01-01-2025", value: "4.9", statusCode: "OK" }],
    });
  });
  await page.goto("/");
  const ipc = page.getByRole("region", { name: "IPC", exact: true });
  const selector = ipc.getByRole("combobox", { name: "Año IPC", exact: true });
  const chart = ipc.getByRole("img", { name: /IPC en doce meses/ });
  await expect(selector).toHaveValue("2025");
  await expect(chart).toHaveAttribute("aria-label", /4\.9/);

  for (const [year, value, tooltip] of [["2024", /3\.8/, "Enero: 3.8 %"], ["2025", /4\.9/, "Enero: 4.9 %"]] as const) {
    await selector.selectOption(year);
    await expect(chart).toHaveAttribute("aria-label", value);
    await chart.scrollIntoViewIfNeeded();
    const bounds = (await chart.boundingBox())!;
    const label = (await chart.locator("svg").getByText("Enero", { exact: true }).boundingBox())!;
    await page.mouse.move(label.x + label.width / 2, bounds.y + bounds.height / 2);
    await expect(page.getByRole("tooltip")).toHaveText(tooltip);
    await expect(selector).toHaveValue(year);
  }
});
