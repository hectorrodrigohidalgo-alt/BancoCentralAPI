import { getIpcCoverage, getIpcSeries, getLatestIpcYear } from "../lib/ipc.ts";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const year = searchParams.get("year");
  try {
    if (searchParams.get("coverage") === "true") return Response.json(await getIpcCoverage());
    const selectedYear = year === null ? await getLatestIpcYear() : Number(year);
    return Response.json(await getIpcSeries(selectedYear));
  } catch {
    return Response.json(
      { error: "No fue posible consultar el IPC. Intenta nuevamente." },
      { status: 502 },
    );
  }
}
