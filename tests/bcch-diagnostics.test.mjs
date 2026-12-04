import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { getDollarSeries } from "../src/lib/dollar.ts";
import { getUfSeries } from "../src/lib/uf.ts";

const secret = "private-test-token";
const observations = [{ indexDateString: "02-11-2026", value: "40000.25", statusCode: "OK" }];
const queries = [
  ["dollar", () => getDollarSeries("2026-11-02", "2026-11-06"), { Series: { Obs: observations } }, observations],
  ["uf", () => getUfSeries("2026-11-02", "2026-11-06"), { Series: { Obs: observations } }, observations],
];

function capture(t) {
  const original = process.env.BCCH_API_TOKEN;
  process.env.BCCH_API_TOKEN = secret;
  t.after(() => {
    if (original === undefined) delete process.env.BCCH_API_TOKEN;
    else process.env.BCCH_API_TOKEN = original;
  });
  const entries = [];
  t.mock.method(console, "info", (...args) => entries.push(args));
  t.mock.method(console, "error", (...args) => entries.push(args));
  return entries;
}

test("Registra Ã©xitos y cada etapa de fallo sin copiar credenciales ni respuestas", async (t) => {
  for (const [index, [indicator, query, payload, expected]] of queries.entries()) {
    const cases = [
      ["success", () => Response.json({ Codigo: 0, ...payload }), 200, "application/json", 0],
      ["connection", () => { throw new Error(`https://example.test/?token=${secret}`); }, null, null, null],
      ["json", () => new Response(`<html>${secret}</html>`, { headers: { "content-type": "text/html" } }), 200, "text/html", null],
      ["provider", () => Response.json({ Codigo: -5, Descripcion: `private detail ${secret}` }), 200, "application/json", -5],
      ["provider", () => Response.json({ Codigo: 0 }, { status: 503 }), 503, "application/json", 0],
      ["provider", () => Response.json({ Codigo: secret }), 200, "application/json", null],
      ["structure", () => Response.json({ Codigo: 0, private: secret }), 200, "application/json", 0],
      ["structure", () => Response.json(null), 200, "application/json", null],
      ["structure", () => Response.json({ ...payload }), 200, "application/json", null],
      ["json", () => new Response(secret, { headers: { "content-type": `private/${secret}` } }), 200, "other", null],
    ];
    for (const [scenario, response, status, contentType, providerCode] of cases) {
      await t.test(`${index}: ${indicator} ${scenario} ${status} ${contentType} ${providerCode}`, async (t) => {
        const entries = capture(t);
        t.mock.method(globalThis, "fetch", async () => response());
        if (scenario === "success") assert.deepEqual(await query(), expected);
        else await assert.rejects(query, (error) => {
          assert.ok(!error.message.includes(secret));
          return true;
        });
        const expectedDiagnostic = { indicator, tokenConfigured: true, status, contentType, providerCode, stage: scenario };
        if (providerCode === -5) expectedDiagnostic.tokenDiagnostics = {
          length: secret.length,
          sha256: createHash("sha256").update(secret).digest("hex"),
          hasOuterWhitespace: false,
          hasBoundaryQuotes: false,
          hasLineBreak: false,
        };
        assert.deepEqual(entries, [["[bcch]", expectedDiagnostic]]);
        assert.ok(!JSON.stringify(entries).includes(secret));
        assert.ok(!JSON.stringify(entries).includes("private detail"));
      });
    }
  }
});

test("Distingue una credencial ausente o vacÃ­a sin mostrar su valor", async (t) => {
  for (const value of [undefined, "", "   ", secret]) {
    await t.test(String(value), async (t) => {
      const entries = capture(t);
      if (value === undefined) delete process.env.BCCH_API_TOKEN;
      else process.env.BCCH_API_TOKEN = value;
      t.mock.method(globalThis, "fetch", async () => Response.json({ Codigo: -5 }));
      await assert.rejects(() => getUfSeries("2026-11-02", "2026-11-06"));
      assert.equal(entries[0][1].tokenConfigured, value === secret);
      assert.ok(!JSON.stringify(entries).includes(secret));
    });
  }
});
