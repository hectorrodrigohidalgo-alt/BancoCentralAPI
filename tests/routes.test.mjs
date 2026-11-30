import assert from "node:assert/strict";
import test from "node:test";

test("Rechaza fechas omitidas o vacías con HTTP 400 sin consultar al proveedor", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-11-12T01:00:00Z") });
  const fetchMock = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ Codigo: 0, Series: { Obs: [] } }),
  );
  const { GET } = await import("../src/app/api/[indicator]/route.ts");

  for (const indicator of ["uf", "dollar"]) {
    for (const query of [
      "",
      "startDate=",
      "endDate=",
      "startDate=&endDate=",
      "startDate=2026-11-01",
      "endDate=2026-11-11",
      "startDate=&endDate=2026-11-11",
      "startDate=2026-11-01&endDate=",
    ]) {
      const url = `http://localhost/api/${indicator}?${query}`;
      const response = await GET(new Request(url), {
        params: Promise.resolve({ indicator }),
      });
      assert.equal(response.status, 400, url);
      assert.deepEqual(await response.json(), { error: "Debes enviar ambas fechas" }, url);
      assert.equal(fetchMock.mock.callCount(), 0, url);
    }
  }
});

test("Rechaza formatos distintos de YYYY-MM-DD sin consultar al proveedor", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-11-12T01:00:00Z") });
  const fetchMock = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ Codigo: 0, Series: { Obs: [] } }),
  );
  const { GET } = await import("../src/app/api/[indicator]/route.ts");

  for (const indicator of ["uf", "dollar"]) {
    for (const parameter of ["startDate", "endDate"]) {
      for (const invalid of [
        "01-11-2026", "2026/11/01", "2026-1-01", "2026-11-1",
        "26-11-01", "20261101", "ayer", "2026-11-01T00:00:00Z",
        " 2026-11-01", "2026-11-01 ", "2026-11-01\n", "   ",
      ]) {
        const query = new URLSearchParams({ startDate: "2026-11-01", endDate: "2026-11-11" });
        query.set(parameter, invalid);
        const url = `http://localhost/api/${indicator}?${query}`;
        const response = await GET(new Request(url), {
          params: Promise.resolve({ indicator }),
        });
        assert.equal(response.status, 400, url);
        assert.deepEqual(await response.json(), {
          error: "Las fechas deben ser válidas y tener formato YYYY-MM-DD",
        }, url);
        assert.equal(fetchMock.mock.callCount(), 0, url);
      }
    }
  }
});

test("Rechaza fechas inexistentes, incluido el 29 de febrero no bisiesto, sin consultar al proveedor", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-11-12T01:00:00Z") });
  const fetchMock = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ Codigo: 0, Series: { Obs: [] } }),
  );
  const { GET } = await import("../src/app/api/[indicator]/route.ts");

  for (const indicator of ["uf", "dollar"]) {
    for (const parameter of ["startDate", "endDate"]) {
      for (const invalid of [
        "2026-02-30", "2026-02-29", "1900-02-29", "2100-02-29",
        "2024-02-30", "2000-02-30", "2026-04-31", "2026-11-31",
        "2026-00-10", "2026-13-01", "2026-01-00", "2026-01-32",
      ]) {
        const query = new URLSearchParams({ startDate: "2026-11-01", endDate: "2026-11-11" });
        query.set(parameter, invalid);
        const url = `http://localhost/api/${indicator}?${query}`;
        const response = await GET(new Request(url), {
          params: Promise.resolve({ indicator }),
        });
        assert.equal(response.status, 400, url);
        assert.deepEqual(await response.json(), {
          error: "Las fechas deben ser válidas y tener formato YYYY-MM-DD",
        }, url);
        assert.equal(fetchMock.mock.callCount(), 0, url);
      }
    }
  }
});

test("Acepta fechas válidas, incluido el 29 de febrero bisiesto, al corregir una consulta rechazada", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-11-12T01:00:00Z") });
  let observations = [];
  const fetchMock = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ Codigo: 0, Series: { Obs: observations } }),
  );
  const { GET } = await import("../src/app/api/[indicator]/route.ts");

  for (const [indicator, series] of [["uf", "F073.UFF.PRE.Z.D"], ["dollar", "F073.TCO.PRE.Z.D"]]) {
    for (const [invalid, startDate, endDate, indexDateString] of [
      ["", "2026-11-01", "2026-11-11", "02-11-2026"],
      ["startDate=29-02-2000&endDate=2000-02-29", "2000-02-29", "2000-02-29", "29-02-2000"],
      ["startDate=2024-02-30&endDate=2024-02-30", "2024-02-29", "2024-02-29", "29-02-2024"],
    ]) {
      fetchMock.mock.resetCalls();
      const context = { params: Promise.resolve({ indicator }) };
      const rejected = await GET(new Request(`http://localhost/api/${indicator}?${invalid}`), context);
      assert.equal(rejected.status, 400);
      assert.equal(fetchMock.mock.callCount(), 0);

      observations = [{ indexDateString, value: "40000.25", statusCode: "OK" }];
      const query = new URLSearchParams({ startDate, endDate });
      const corrected = await GET(new Request(`http://localhost/api/${indicator}?${query}`), context);
      assert.equal(corrected.status, 200);
      assert.deepEqual(await corrected.json(), observations);
      assert.equal(fetchMock.mock.callCount(), 1);
      const providerUrl = new URL(fetchMock.mock.calls[0].arguments[0]);
      assert.equal(providerUrl.searchParams.get("timeseries"), series);
      assert.equal(providerUrl.searchParams.get("firstdate"), startDate);
      assert.equal(providerUrl.searchParams.get("lastdate"), endDate);
    }
  }
});

test("Conserva los avisos de rango invertido y fechas futuras, su prioridad y hoy en Santiago", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-11-12T01:00:00Z") });
  const observations = [{ indexDateString: "11-11-2026", value: "40000.25", statusCode: "OK" }];
  const fetchMock = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ Codigo: 0, Series: { Obs: observations } }),
  );
  const { GET } = await import("../src/app/api/[indicator]/route.ts");

  for (const indicator of ["uf", "dollar"]) {
    fetchMock.mock.resetCalls();
    const context = { params: Promise.resolve({ indicator }) };
    for (const [startDate, endDate, message] of [
      ["2026-11-10", "2026-11-02", "La fecha inicial no puede ser posterior a la fecha final"],
      ["2026-11-20", "2026-11-19", "La fecha inicial no puede ser posterior a la fecha final"],
      ["2026-11-12", "2026-11-11", "La fecha inicial no puede ser posterior a la fecha final"],
      ["2026-11-11", "2026-11-12", "Las fechas no pueden ser posteriores a hoy"],
      ["2026-11-12", "2026-11-12", "Las fechas no pueden ser posteriores a hoy"],
    ]) {
      const query = new URLSearchParams({ startDate, endDate });
      const url = `http://localhost/api/${indicator}?${query}`;
      const rejected = await GET(new Request(url), context);
      assert.equal(rejected.status, 400, url);
      assert.deepEqual(await rejected.json(), { error: message }, url);
      assert.equal(fetchMock.mock.callCount(), 0, url);
    }

    const today = await GET(new Request(
      `http://localhost/api/${indicator}?startDate=2026-11-11&endDate=2026-11-11`,
    ), context);
    assert.equal(today.status, 200);
    assert.deepEqual(await today.json(), observations);
    assert.equal(fetchMock.mock.callCount(), 1);
  }
});

test("Delega dólar al handler correspondiente y rechaza indicadores desconocidos sin consultar al proveedor", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-11-12T01:00:00Z") });
  const observations = [{ indexDateString: "03-11-2026", value: "952.50", statusCode: "OK" }];
  const fetchMock = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ Codigo: 0, Series: { Obs: observations } }),
  );
  const { GET } = await import("../src/app/api/[indicator]/route.ts");

  const unknown = await GET(new Request("http://localhost/api/desconocido"), {
    params: Promise.resolve({ indicator: "desconocido" }),
  });
  assert.equal(unknown.status, 404);
  assert.deepEqual(await unknown.json(), { error: "Indicador no encontrado" });
  assert.equal(fetchMock.mock.callCount(), 0);

  const response = await GET(new Request("http://localhost/api/dollar?startDate=2026-11-02&endDate=2026-11-10"), {
    params: Promise.resolve({ indicator: "dollar" }),
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), observations);
  assert.equal(fetchMock.mock.callCount(), 1);
  const url = new URL(fetchMock.mock.calls[0].arguments[0]);
  assert.equal(url.searchParams.get("timeseries"), "F073.TCO.PRE.Z.D");
  assert.equal(url.searchParams.get("firstdate"), "2026-11-02");
  assert.equal(url.searchParams.get("lastdate"), "2026-11-10");
});
