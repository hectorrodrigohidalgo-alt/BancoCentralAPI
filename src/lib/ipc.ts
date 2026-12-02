import "server-only";

export type IpcObservation = {
  indexDateString: string;
  value: string;
  statusCode: string;
};

export async function getIpcSeries(year: number): Promise<IpcObservation[]> {
  // La variación en doce meses validada comienza en marzo de 1929.
  if (year < 1929) return [];
  const url = new URL("https://si3.bcentral.cl/SieteRestWS/SieteRestWS.ashx");
  url.search = new URLSearchParams({
    token: process.env.BCCH_API_TOKEN!,
    function: "GetSeries",
    timeseries: "F074.IPC.IND.Z.EP09.C.M",
    firstdate: year === 1929 ? "1929-03-01" : `${year}-01-01`,
    lastdate: `${year}-12-31`,
  }).toString();
  try {
    const response = await fetch(url);
    const data = await response.json();
    if (!response.ok || data.Codigo !== 0) {
      throw new Error("Error en la consulta al Banco Central");
    }
    const observations: IpcObservation[] = data.Series.Obs ?? [];
    return observations.filter(({ statusCode, value }) =>
      statusCode === "OK" && typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value)),
    );
  } catch {
    throw new Error("No fue posible consultar el IPC. Intenta nuevamente.");
  }
}

export async function getLatestIpcYear(): Promise<number> {
  const url = new URL("https://si3.bcentral.cl/SieteRestWS/SieteRestWS.ashx");
  url.search = new URLSearchParams({
    token: process.env.BCCH_API_TOKEN!,
    function: "SearchSeries",
    frequency: "MONTHLY",
  }).toString();
  const response = await fetch(url);
  const data = await response.json();
  const series: { seriesId: string; lastObservation: string }[] = data.SeriesInfos;
  const ipc = series.find(({ seriesId }) => seriesId === "F074.IPC.IND.Z.EP09.C.M")!;
  return Number(ipc.lastObservation.split("-")[2]);
}

export async function getIpcCoverage(): Promise<{ firstYear: number; lastYear: number }> {
  const url = new URL("https://si3.bcentral.cl/SieteRestWS/SieteRestWS.ashx");
  url.search = new URLSearchParams({
    token: process.env.BCCH_API_TOKEN!,
    function: "SearchSeries",
    frequency: "MONTHLY",
  }).toString();
  const response = await fetch(url);
  const data = await response.json();
  const series: { seriesId: string; firstObservation: string; lastObservation: string }[] = data.SeriesInfos;
  const ipc = series.find(({ seriesId }) => seriesId === "F074.IPC.IND.Z.EP09.C.M")!;
  return {
    firstYear: Math.max(1929, Number(ipc.firstObservation.split("-")[2])),
    lastYear: Number(ipc.lastObservation.split("-")[2]),
  };
}
