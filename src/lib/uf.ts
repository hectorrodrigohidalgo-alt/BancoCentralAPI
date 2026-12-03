import "server-only";
import { fetchBcch, readObservations } from "./bcch-client.ts";

export type UfObservation = {
  indexDateString: string;
  value: string;
  statusCode: string;
};

export async function getUfSeries(startDate: string, endDate: string): Promise<UfObservation[]> {
  const url = new URL("https://si3.bcentral.cl/SieteRestWS/SieteRestWS.ashx");
  url.search = new URLSearchParams({
    token: process.env.BCCH_API_TOKEN!,
    function: "GetSeries",
    timeseries: "F073.UFF.PRE.Z.D",
    firstdate: startDate,
    lastdate: endDate,
  }).toString();
  return fetchBcch("uf", url, readObservations);
}
