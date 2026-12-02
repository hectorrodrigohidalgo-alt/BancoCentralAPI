import { expect, test } from "@playwright/test";

test("Actualiza la referencia, su vigencia y fuente al cambiar de año", async ({ page }) => {
  await page.route("**/api/dollar?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/uf?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/ipc*", (route) => {
    const query = new URL(route.request().url()).searchParams;
    if (query.get("coverage") === "true") return route.fulfill({ json: { firstYear: 1991, lastYear: 2026 } });
    const year = query.get("year") ?? "1991";
    return route.fulfill({ json: [{ indexDateString: `01-12-${year}`, value: "18.7", statusCode: "OK" }] });
  });
  await page.goto("/");
  const ipc = page.getByRole("region", { name: "IPC", exact: true });
  const selector = ipc.getByRole("combobox", { name: "Año IPC", exact: true });
  await expect(selector).toHaveValue("1991");
  const svg = ipc.getByRole("img", { name: /IPC en doce meses/ }).locator("svg");
  const annualSource = "https://www.bcentral.cl/documents/33528/133333/bcch_archivo_104215_es.pdf#page=38";
  const regimeSource = "https://www.bcentral.cl/documents/33528/133214/bcch_presentac_163567_es.pdf/1a3f7733-6d0d-35d2-af94-d3448e7d56b0?t=1698139709970";

  for (const [year, label, source] of [
    ["1995", "Meta de inflación: 8 % (diciembre 1995)", annualSource],
    ["2000", "Meta de inflación: 3.5 % (diciembre 2000)", annualSource],
    ["2001", "Meta de inflación: 2–4 % (vigencia continua)", `${regimeSource}#page=13`],
    ["2006", "Meta de inflación: 2–4 % (vigencia continua)", `${regimeSource}#page=13`],
    ["2007", "Meta de inflación: 3 %", `${regimeSource}#page=14`],
    ["2026", "Meta de inflación: 3 %", "https://www.bcentral.cl/areas/politica-monetaria"],
  ]) {
    await selector.selectOption(year);
    await expect(svg.getByText(/^Meta de inflación:/)).toHaveText(label);
    await expect(ipc.getByRole("link", { name: /Banco Central de Chile/ })).toHaveAttribute("href", source);
  }
});
