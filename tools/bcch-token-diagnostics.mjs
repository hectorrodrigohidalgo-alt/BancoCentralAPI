import envConfig from "@next/env";
import { describeRequestToken } from "../src/lib/bcch-token-diagnostics.mjs";

try {
  envConfig.loadEnvConfig(process.cwd(), false, { info() {}, error() {} });
  const token = process.env.BCCH_API_TOKEN;
  if (token === undefined || token === "") {
    console.error("BCCH_API_TOKEN no está configurado. Ejecuta el comando desde la raíz del proyecto con .env.local disponible.");
    process.exitCode = 1;
  } else {
    const url = new URL("https://si3.bcentral.cl/SieteRestWS/SieteRestWS.ashx");
    url.search = new URLSearchParams({ token }).toString();
    console.info(JSON.stringify({ tokenDiagnostics: describeRequestToken(url) }, null, 2));
  }
} catch {
  console.error("No fue posible calcular el diagnóstico local del token.");
  process.exitCode = 1;
}
