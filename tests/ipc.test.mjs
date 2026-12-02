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

test("Identifica el último año con observaciones disponibles", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-01-03T15:00:00Z") });
  let lastObservation = "01-12-2025";
  const fetchMock = t.mock.method(globalThis, "fetch", async () => Response.json({
    Codigo: 0,
    SeriesInfos: [
      { seriesId: "F074.IPC.IND.Z.EP23.C.M", lastObservation: "01-01-2026" },
      { seriesId: "F074.IPC.IND.Z.EP09.C.M", lastObservation, updatedAt: "02-01-2026" },
    ],
  }));
  const { getLatestIpcYear } = await import("../src/lib/ipc.ts");

  assert.equal(await getLatestIpcYear(), 2025);
  lastObservation = "01-12-2024";
  assert.equal(await getLatestIpcYear(), 2024);
  const url = new URL(fetchMock.mock.calls[0].arguments[0]);
  assert.equal(url.origin + url.pathname, "https://si3.bcentral.cl/SieteRestWS/SieteRestWS.ashx");
  assert.equal(url.searchParams.get("function"), "SearchSeries");
  assert.equal(url.searchParams.get("frequency"), "MONTHLY");
});

test("Expone la consulta anual del IPC mediante la API", async (t) => {
  const observations2024 = [{ indexDateString: "01-12-2024", value: "4.5", statusCode: "OK" }];
  const observations2025 = [{ indexDateString: "01-12-2025", value: "3.5", statusCode: "OK" }];
  const fetchMock = t.mock.method(globalThis, "fetch", async (input) => {
    const query = new URL(input).searchParams;
    if (query.get("function") === "SearchSeries") return Response.json({ Codigo: 0, SeriesInfos: [
      { seriesId: "F074.IPC.IND.Z.EP09.C.M", lastObservation: "01-12-2025" },
    ] });
    return Response.json({ Codigo: 0, Series: {
      Obs: query.get("firstdate") === "2024-01-01" ? observations2024 : observations2025,
    } });
  });
  const { GET } = await import("../src/app/api/[indicator]/route.ts");

  for (const [query, expected, firstdate, lastdate] of [
    ["?year=2024", observations2024, "2024-01-01", "2024-12-31"],
    ["?year=2025", observations2025, "2025-01-01", "2025-12-31"],
    ["", observations2025, "2025-01-01", "2025-12-31"],
  ]) {
    const response = await GET(new Request(`http://localhost/api/ipc${query}`), {
      params: Promise.resolve({ indicator: "ipc" }),
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), expected);
    const providerQuery = new URL(fetchMock.mock.calls.at(-1).arguments[0]).searchParams;
    assert.equal(providerQuery.get("timeseries"), "F074.IPC.IND.Z.EP09.C.M");
    assert.equal(providerQuery.get("firstdate"), firstdate);
    assert.equal(providerQuery.get("lastdate"), lastdate);
  }
});

test("Obtiene los años inicial y final del IPC", async (t) => {
  let firstObservation = "01-03-1928";
  let lastObservation = "01-12-2025";
  const fetchMock = t.mock.method(globalThis, "fetch", async () => Response.json({
    Codigo: 0,
    SeriesInfos: [
      { seriesId: "F074.IPC.IND.Z.EP23.C.M", firstObservation: "01-12-2009", lastObservation: "01-01-2026" },
      { seriesId: "F074.IPC.IND.Z.EP09.C.M", firstObservation, lastObservation },
    ],
  }));
  const { getIpcCoverage } = await import("../src/lib/ipc.ts");

  assert.deepEqual(await getIpcCoverage(), { firstYear: 1929, lastYear: 2025 });
  firstObservation = "01-06-1960";
  lastObservation = "01-10-2024";
  assert.deepEqual(await getIpcCoverage(), { firstYear: 1960, lastYear: 2024 });
  const url = new URL(fetchMock.mock.calls[0].arguments[0]);
  assert.equal(url.origin + url.pathname, "https://si3.bcentral.cl/SieteRestWS/SieteRestWS.ashx");
  assert.equal(url.searchParams.get("function"), "SearchSeries");
  assert.equal(url.searchParams.get("frequency"), "MONTHLY");
});

test("Expone la cobertura mediante la API", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => Response.json({
    Codigo: 0,
    SeriesInfos: [{
      seriesId: "F074.IPC.IND.Z.EP09.C.M",
      firstObservation: "01-03-1928",
      lastObservation: "01-12-2025",
    }],
  }));
  const { GET } = await import("../src/app/api/[indicator]/route.ts");

  const response = await GET(new Request("http://localhost/api/ipc?coverage=true"), {
    params: Promise.resolve({ indicator: "ipc" }),
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { firstYear: 1929, lastYear: 2025 });
  assert.equal(fetchMock.mock.callCount(), 1);
  const query = new URL(fetchMock.mock.calls[0].arguments[0]).searchParams;
  assert.equal(query.get("function"), "SearchSeries");
  assert.equal(query.get("frequency"), "MONTHLY");
});

test("Limita la variación en doce meses al período desde marzo de 1929", async (t) => {
  const observations = [
    { indexDateString: "01-03-1929", value: "4", statusCode: "OK" },
    { indexDateString: "01-12-1929", value: "7.4", statusCode: "OK" },
  ];
  const fetchMock = t.mock.method(globalThis, "fetch", async (input) => Response.json({ Codigo: 0, Series: {
    Obs: new URL(input).searchParams.get("firstdate") === "1928-01-01"
      ? [{ indexDateString: "01-03-1928", value: "4.5265163E-07", statusCode: "OK" }]
      : observations,
  } }));
  const { getIpcSeries } = await import("../src/lib/ipc.ts");

  assert.deepEqual(await getIpcSeries(1928), []);
  assert.equal(fetchMock.mock.callCount(), 0);
  assert.deepEqual(await getIpcSeries(1929), observations);
  const query = new URL(fetchMock.mock.calls[0].arguments[0]).searchParams;
  assert.equal(query.get("firstdate"), "1929-03-01");
  assert.equal(query.get("lastdate"), "1929-12-31");
});
