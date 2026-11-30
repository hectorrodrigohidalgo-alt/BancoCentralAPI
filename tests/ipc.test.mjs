import assert from "node:assert/strict";
import test from "node:test";

test("Consulta la serie oficial del IPC en doce meses para el año solicitado", async (t) => {
  const originalToken = process.env.BCCH_API_TOKEN;
  t.after(() => {
    if (originalToken === undefined) delete process.env.BCCH_API_TOKEN;
    else process.env.BCCH_API_TOKEN = originalToken;
  });
  process.env.BCCH_API_TOKEN = "token-ipc-de-prueba";
  const observations = [{ indexDateString: "01-01-2025", value: "4.9", statusCode: "OK" }];
  const fetchMock = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ Codigo: 0, Series: { Obs: observations } }),
  );
  const { getIpcSeries } = await import("../src/lib/ipc.ts");

  assert.deepEqual(await getIpcSeries(2025), observations);
  assert.equal(fetchMock.mock.callCount(), 1);
  const url = new URL(fetchMock.mock.calls[0].arguments[0]);
  assert.equal(url.origin + url.pathname, "https://si3.bcentral.cl/SieteRestWS/SieteRestWS.ashx");
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    token: "token-ipc-de-prueba",
    function: "GetSeries",
    timeseries: "F074.IPC.IND.Z.EP09.C.M",
    firstdate: "2025-01-01",
    lastdate: "2025-12-31",
  });
});

test("Conserva valores negativos y cero, y descarta observaciones inválidas", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ Codigo: 0, Series: { Obs: [
    { indexDateString: "01-01-2025", value: "-0.4", statusCode: "OK" },
    { indexDateString: "01-02-2025", value: "0", statusCode: "OK" },
    { indexDateString: "01-03-2025", value: "4.9", statusCode: "OK" },
    { indexDateString: "01-04-2025", value: "", statusCode: "OK" },
    { indexDateString: "01-05-2025", value: "   ", statusCode: "OK" },
    { indexDateString: "01-06-2025", value: null, statusCode: "OK" },
    { indexDateString: "01-07-2025", value: "NaN", statusCode: "OK" },
    { indexDateString: "01-08-2025", value: "Infinity", statusCode: "OK" },
    { indexDateString: "01-09-2025", value: "desconocido", statusCode: "OK" },
    { indexDateString: "01-10-2025", value: "4.0", statusCode: "ND" },
    { indexDateString: "01-11-2025", statusCode: "OK" },
    { indexDateString: "01-12-2025", value: 3.5, statusCode: "OK" },
  ] } }));
  const { getIpcSeries } = await import("../src/lib/ipc.ts");

  assert.deepEqual(await getIpcSeries(2025), [
    { indexDateString: "01-01-2025", value: "-0.4", statusCode: "OK" },
    { indexDateString: "01-02-2025", value: "0", statusCode: "OK" },
    { indexDateString: "01-03-2025", value: "4.9", statusCode: "OK" },
  ]);
});

test("Devuelve una lista vacía cuando no hay observaciones", async (t) => {
  let observations = null;
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ Codigo: 0, Series: { Obs: observations } }),
  );
  const { getIpcSeries } = await import("../src/lib/ipc.ts");

  for (const empty of [null, undefined, []]) {
    observations = empty;
    assert.deepEqual(await getIpcSeries(2025), []);
  }
});

test("Comunica errores del proveedor sin exponer credenciales", async (t) => {
  let failure = -5;
  t.mock.method(globalThis, "fetch", async () => {
    if (failure === "network") throw new Error("Fallo interno: token=token-ipc-de-prueba");
    if (failure === "json") return new Response("JSON inválido: token=token-ipc-de-prueba");
    return Response.json({
      Codigo: failure === "http" ? 0 : failure,
      Descripcion: "Detalle interno: token=token-ipc-de-prueba",
      Series: { Obs: [] },
    }, { status: failure === "http" ? 503 : 200 });
  });
  const { getIpcSeries } = await import("../src/lib/ipc.ts");

  for (const outcome of [-5, 12345, "http", "network", "json"]) {
    failure = outcome;
    await assert.rejects(
      getIpcSeries(2025),
      new Error("No fue posible consultar el IPC. Intenta nuevamente."),
    );
  }
});
