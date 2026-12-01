"use client";

import { useEffect, useState } from "react";
import type { IpcObservation } from "../lib/ipc";
import IndicatorChart from "./indicator-chart";

export default function IpcPanel() {
  const [year, setYear] = useState("");
  const [years, setYears] = useState<number[]>([]);
  const [observations, setObservations] = useState<IpcObservation[]>([]);
  const [isEmpty, setIsEmpty] = useState(false);
  const [hasError, setHasError] = useState(false);
  const inflationTarget: number | [number, number] | undefined = year === "1991" ? [15, 20] : year === "2018" ? 3 : undefined;
  const targetSource = year === "1991" ? {
    name: "Banco Central de Chile — Economía Chilena, diciembre 2008, cuadro 2",
    url: "https://www.bcentral.cl/documents/33528/133333/bcch_archivo_104215_es.pdf#page=38",
  } : {
    name: "Banco Central de Chile — Memoria Anual 2018",
    url: "https://si2.bcentral.cl/public/publicaciones_digitales/memoriaanual2018/4-politica-monetaria/",
  };
  useEffect(() => {
    let active = true;
    void fetch("/api/ipc")
      .then((response) => {
        if (!response.ok) throw new Error("Consulta fallida");
        return response.json();
      })
      .then((observations: IpcObservation[]) => {
        if (active) {
          setYear(observations[0]?.indexDateString.slice(-4) ?? "");
          setObservations(observations);
          setIsEmpty(observations.length === 0);
        }
      })
      .catch(() => { if (active) { setYear(""); setHasError(true); } });
    void fetch("/api/ipc?coverage=true")
      .then((response) => response.ok ? response.json() : null)
      .then((coverage: { firstYear: number; lastYear: number } | null) => {
        if (active && coverage) setYears(Array.from(
          { length: coverage.lastYear - coverage.firstYear + 1 }, (_, index) => coverage.lastYear - index,
        ));
      })
      .catch(() => { if (active) setYears([]); });
    return () => { active = false; };
  }, []);

  function changeYear(selectedYear: string) {
    setYear(selectedYear);
    setIsEmpty(false);
    setHasError(false);
    void fetch(`/api/ipc?year=${selectedYear}`)
      .then((response) => {
        if (!response.ok) throw new Error("Consulta fallida");
        return response.json();
      })
      .then((data: IpcObservation[]) => {
        setObservations(data);
        setIsEmpty(data.length === 0);
      })
      .catch(() => { setObservations([]); setHasError(true); });
  }

  return (
    <section aria-labelledby="ipc-title">
      <h2 id="ipc-title">IPC</h2>
      {year && <label>Año IPC
        <select value={year} onChange={(event) => changeYear(event.target.value)}>
          {(years.length ? years : [Number(year)]).map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>}
      {hasError && <p role="alert">No fue posible consultar el IPC. Intenta nuevamente.</p>}
      {isEmpty && <p role="status">Sin datos de IPC para el año seleccionado.</p>}
      {observations.length > 0 && <IndicatorChart indicator="ipc" result={{ mode: "single", observations }} inflationTarget={inflationTarget} />}
      {observations.length > 0 && inflationTarget === undefined && <p role="status">
        No hay una meta de inflación documentada para {year} en este sitio.
      </p>}
      {observations.length > 0 && inflationTarget !== undefined && <p>Fuente: <a
        href={targetSource.url}
      >{targetSource.name}</a></p>}
    </section>
  );
}
