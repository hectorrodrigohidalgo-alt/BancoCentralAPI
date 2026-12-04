import "server-only";
import { describeRequestToken } from "./bcch-token-diagnostics.mjs";

type Indicator = "dollar" | "uf" | "ipc";
type Stage = "connection" | "json" | "provider" | "structure";
const knownContentTypes = new Set([
  "application/json", "text/json", "text/html", "text/plain", "application/xml", "text/xml",
]);

export function requireRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Respuesta inesperada del Banco Central");
  }
  return value as Record<string, unknown>;
}

// Solo se registran campos controlados: nunca URL, cuerpo, token ni excepciones.
export async function fetchBcch<T>(
  indicator: Indicator,
  url: URL,
  parse: (data: Record<string, unknown>) => T,
): Promise<T> {
  const diagnostic: {
    indicator: Indicator;
    tokenConfigured: boolean;
    status: number | null;
    contentType: string | null;
    providerCode: number | null;
    stage: Stage;
  } = {
    indicator,
    tokenConfigured: Boolean(process.env.BCCH_API_TOKEN?.trim()),
    status: null,
    contentType: null,
    providerCode: null,
    stage: "connection",
  };
  try {
    const response = await fetch(url);
    diagnostic.status = response.status;
    // Normalizamos con una lista cerrada, sin copiar cabeceras arbitrarias.
    const mime = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    diagnostic.contentType = mime
      ? knownContentTypes.has(mime) ? mime : "other"
      : null;
    diagnostic.stage = "json";
    const raw: unknown = await response.json();
    diagnostic.stage = "structure";
    const data = requireRecord(raw);
    diagnostic.providerCode = typeof data.Codigo === "number" && Number.isSafeInteger(data.Codigo)
      ? data.Codigo : null;
    if (!response.ok || (data.Codigo !== undefined && data.Codigo !== 0)) {
      diagnostic.stage = "provider";
      throw new Error("Error en la consulta al Banco Central");
    }
    if (data.Codigo !== 0) throw new Error("Respuesta inesperada del Banco Central");
    const result = parse(data);
    console.info("[bcch]", { ...diagnostic, stage: "success" });
    return result;
  } catch {
    console.error("[bcch]", diagnostic.providerCode === -5
      ? { ...diagnostic, tokenDiagnostics: describeRequestToken(url) }
      : diagnostic);
    throw new Error("Error en la consulta al Banco Central");
  }
}

export function readObservations(data: Record<string, unknown>) {
  const observations = requireRecord(data.Series).Obs ?? [];
  if (!Array.isArray(observations)) throw new Error("Observaciones inesperadas");
  return observations.map(requireRecord).filter(({ statusCode, value }) =>
    statusCode === "OK" && typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value)),
  ) as { indexDateString: string; value: string; statusCode: string }[];
}
