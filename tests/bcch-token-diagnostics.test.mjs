import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { describeRequestToken } from "../src/lib/bcch-token-diagnostics.mjs";
import { getUfSeries } from "../src/lib/uf.ts";
import { GET } from "../src/app/api/[indicator]/route.ts";

function requestUrl(token) {
  const url = new URL("https://example.test/");
  if (token !== null) url.search = new URLSearchParams({ token }).toString();
  return url;
}

test("Compara el valor exacto y detecta diferencias de formato sin normalizar", () => {
  const token = "synthetic-secret-token";
  const baseline = describeRequestToken(requestUrl(token));
  assert.deepEqual(describeRequestToken(requestUrl(token)), baseline);
  assert.equal(baseline.sha256, createHash("sha256").update(token).digest("hex"));
  for (const value of [` ${token}`, `${token} `, `"${token}"`, `'${token}'`, `${token}\r\n`, token.slice(1)]) {
    assert.notEqual(describeRequestToken(requestUrl(value)).sha256, baseline.sha256);
  }
  assert.equal(describeRequestToken(requestUrl(` ${token} `)).hasOuterWhitespace, true);
  assert.equal(describeRequestToken(requestUrl(`"${token}"`)).hasBoundaryQuotes, true);
  assert.equal(describeRequestToken(requestUrl(`${token}\n`)).hasLineBreak, true);
  assert.equal(describeRequestToken(requestUrl(null)).sha256, null);
  assert.equal(describeRequestToken(requestUrl("")).sha256, createHash("sha256").update("").digest("hex"));
});

test("El error -5 describe el token de la solicitud y mantiene privada la respuesta pública", async (t) => {
  const original = process.env.BCCH_API_TOKEN;
  const token = ' "synthetic+%&=ñ-secret"\r\n';
  process.env.BCCH_API_TOKEN = token;
  t.after(() => {
    if (original === undefined) delete process.env.BCCH_API_TOKEN;
    else process.env.BCCH_API_TOKEN = original;
  });
  const logs = [];
  t.mock.method(console, "error", (...args) => logs.push(args));
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url.searchParams.get("token"), token);
    process.env.BCCH_API_TOKEN = "changed-after-request";
    return Response.json({ Codigo: -5, Descripcion: `private-message ${token}` });
  });
  await assert.rejects(() => getUfSeries("2026-11-02", "2026-11-06"));
  assert.deepEqual(logs[0][1].tokenDiagnostics, describeRequestToken(requestUrl(token)));
  process.env.BCCH_API_TOKEN = token;
  const response = await GET(new Request("https://example.test/api/uf?startDate=2026-11-02&endDate=2026-11-06"), {
    params: Promise.resolve({ indicator: "uf" }),
  });
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { error: "No fue posible consultar la UF. Intenta nuevamente." });
  const serialized = JSON.stringify(logs);
  for (const forbidden of ["synthetic", "private-message", "changed-after-request", "https://", "token="]) {
    assert.ok(!serialized.includes(forbidden));
  }
});

test("El comando local usa la misma huella y solo imprime metadatos", () => {
  const token = "synthetic+%=secret-token";
  const result = spawnSync(process.execPath, [
    "--conditions=react-server",
    fileURLToPath(new URL("../tools/bcch-token-diagnostics.mjs", import.meta.url)),
  ], { env: { ...process.env, BCCH_API_TOKEN: token }, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { tokenDiagnostics: describeRequestToken(requestUrl(token)) });
  assert.ok(!result.stdout.includes(token));
  assert.ok(!result.stderr.includes(token));
});
