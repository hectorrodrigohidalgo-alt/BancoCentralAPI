export type InflationTarget = {
  value: number | [number, number];
  horizon: "december" | "continuous";
  source: { name: string; url: string };
};

const annualTargets: Record<number, number | [number, number]> = {
  1991: [15, 20], 1992: [13, 16], 1993: [10, 12], 1994: [9, 11],
  1995: 8, 1996: 6.5, 1997: 5.5, 1998: 4.5, 1999: 4.3, 2000: 3.5,
};
const source = {
  name: "Banco Central de Chile — Economía Chilena, diciembre 2008, cuadro 2",
  url: "https://www.bcentral.cl/documents/33528/133333/bcch_archivo_104215_es.pdf#page=38",
};

export function getInflationTarget(year: number): InflationTarget | undefined {
  if (year >= 2007 && year <= 2026) return {
    value: 3,
    horizon: "continuous",
    source: year === 2018 ? {
      name: "Banco Central de Chile — Memoria Anual 2018",
      url: "https://si2.bcentral.cl/public/publicaciones_digitales/memoriaanual2018/4-politica-monetaria/",
    } : year === 2026 ? {
      name: "Banco Central de Chile — Política Monetaria",
      url: "https://www.bcentral.cl/areas/politica-monetaria",
    } : {
      name: "Banco Central de Chile — Transición hacia el régimen monetario chileno actual, 2007",
      url: "https://www.bcentral.cl/documents/33528/133214/bcch_presentac_163567_es.pdf/1a3f7733-6d0d-35d2-af94-d3448e7d56b0?t=1698139709970#page=14",
    },
  };
  if (year >= 2001 && year <= 2006) return {
    value: [2, 4],
    horizon: "continuous",
    source: {
      name: "Banco Central de Chile — Transición hacia el régimen monetario chileno actual, 2007",
      url: "https://www.bcentral.cl/documents/33528/133214/bcch_presentac_163567_es.pdf/1a3f7733-6d0d-35d2-af94-d3448e7d56b0?t=1698139709970#page=13",
    },
  };
  const value = annualTargets[year];
  return value === undefined ? undefined : { value, horizon: "december", source };
}
