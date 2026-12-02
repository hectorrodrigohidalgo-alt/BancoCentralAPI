import { expect, test } from "@playwright/test";

test("La etiqueta de la banda de inflación tiene contraste legible sobre su fondo", async ({ page }) => {
  await page.route("**/api/dollar?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/uf?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/ipc*", (route) => route.fulfill({ json: route.request().url().includes("coverage")
    ? { firstYear: 1991, lastYear: 1991 }
    : [{ indexDateString: "01-12-1991", value: "18.7", statusCode: "OK" }],
  }));
  await page.goto("/");
  const ipc = page.getByRole("region", { name: "IPC", exact: true });
  const label = ipc.locator("svg").getByText("Meta de inflación: 15–20 % (diciembre 1991)", { exact: true });
  await expect(label).toBeVisible();

  const contrast = await label.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    const band = [...element.closest("svg")!.querySelectorAll("path")].find((path) => {
      const area = path.getBoundingClientRect();
      return getComputedStyle(path).fill !== "none" && area.width > bounds.width && area.height > bounds.height
        && area.left <= bounds.left && area.right >= bounds.right && area.top <= bounds.top && area.bottom >= bounds.bottom;
    });
    if (!band) throw new Error("No se encontró el fondo de la etiqueta de la banda");
    const rgb = (color: string) => color.match(/[\d.]+/g)!.map(Number);
    const style = getComputedStyle(band);
    const fill = rgb(style.fill);
    const alpha = Number(style.fillOpacity) * Number(style.opacity) * (fill[3] ?? 1);
    const background = rgb(getComputedStyle(document.documentElement).backgroundColor)
      .map((channel, index) => fill[index] * alpha + channel * (1 - alpha));
    const luminance = (channels: number[]) => channels.slice(0, 3).reduce((sum, channel, index) => {
      const value = channel / 255;
      return sum + [0.2126, 0.7152, 0.0722][index]
        * (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    }, 0);
    const foregroundLuminance = luminance(rgb(getComputedStyle(element).fill));
    const backgroundLuminance = luminance(background);
    return (Math.max(foregroundLuminance, backgroundLuminance) + 0.05)
      / (Math.min(foregroundLuminance, backgroundLuminance) + 0.05);
  });
  expect(contrast).toBeGreaterThanOrEqual(4.5);
});
