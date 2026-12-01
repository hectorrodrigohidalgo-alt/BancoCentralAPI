import assert from "node:assert/strict";
import test from "node:test";

test("Obtiene las metas anuales de 1991–2000 y sus fuentes", async () => {
  const { getInflationTarget } = await import("../src/lib/inflation-target.ts");
  const source = {
    name: "Banco Central de Chile — Economía Chilena, diciembre 2008, cuadro 2",
    url: "https://www.bcentral.cl/documents/33528/133333/bcch_archivo_104215_es.pdf#page=38",
  };

  for (const [year, value] of [
    [1991, [15, 20]],
    [1992, [13, 16]],
    [1993, [10, 12]],
    [1994, [9, 11]],
    [1995, 8],
    [1996, 6.5],
    [1997, 5.5],
    [1998, 4.5],
    [1999, 4.3],
    [2000, 3.5],
  ]) {
    assert.deepEqual(getInflationTarget(year), { value, horizon: "december", source });
  }
});

test("Aplica el rango continuo de 2001–2006", async () => {
  const { getInflationTarget } = await import("../src/lib/inflation-target.ts");

  for (const year of [2001, 2002, 2003, 2004, 2005, 2006]) {
    assert.deepEqual(getInflationTarget(year), {
      value: [2, 4],
      horizon: "continuous",
      source: {
        name: "Banco Central de Chile — Transición hacia el régimen monetario chileno actual, 2007",
        url: "https://www.bcentral.cl/documents/33528/133214/bcch_presentac_163567_es.pdf/1a3f7733-6d0d-35d2-af94-d3448e7d56b0?t=1698139709970#page=13",
      },
    });
  }
});

test("Aplica la meta central desde 2007 hasta 2026", async () => {
  const { getInflationTarget } = await import("../src/lib/inflation-target.ts");
  const historicalSource = {
    name: "Banco Central de Chile — Transición hacia el régimen monetario chileno actual, 2007",
    url: "https://www.bcentral.cl/documents/33528/133214/bcch_presentac_163567_es.pdf/1a3f7733-6d0d-35d2-af94-d3448e7d56b0?t=1698139709970#page=14",
  };
  const source2018 = {
    name: "Banco Central de Chile — Memoria Anual 2018",
    url: "https://si2.bcentral.cl/public/publicaciones_digitales/memoriaanual2018/4-politica-monetaria/",
  };
  const currentSource = {
    name: "Banco Central de Chile — Política Monetaria",
    url: "https://www.bcentral.cl/areas/politica-monetaria",
  };
  for (const [year, source] of [
    [2007, historicalSource], [2008, historicalSource], [2009, historicalSource],
    [2010, historicalSource], [2011, historicalSource], [2012, historicalSource],
    [2013, historicalSource], [2014, historicalSource], [2015, historicalSource],
    [2016, historicalSource], [2017, historicalSource], [2018, source2018],
    [2019, historicalSource], [2020, historicalSource], [2021, historicalSource],
    [2022, historicalSource], [2023, historicalSource], [2024, historicalSource],
    [2025, historicalSource], [2026, currentSource],
  ]) {
    assert.deepEqual(getInflationTarget(year), { value: 3, horizon: "continuous", source });
  }
});
