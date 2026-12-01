"use client";

import { useEffect, useState } from "react";
import type { IpcObservation } from "../lib/ipc";

export default function IpcPanel() {
  const [year, setYear] = useState("");
  const [years, setYears] = useState<number[]>([]);
  useEffect(() => {
    let active = true;
    void fetch("/api/ipc")
      .then((response) => response.ok ? response.json() : [])
      .then((observations: IpcObservation[]) => {
        if (active) setYear(observations[0]?.indexDateString.slice(-4) ?? "");
      })
      .catch(() => { if (active) setYear(""); });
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

  return (
    <section aria-labelledby="ipc-title">
      <h2 id="ipc-title">IPC</h2>
      {year && <label>Año IPC
        <select defaultValue={year}>
          {(years.length ? years : [Number(year)]).map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>}
    </section>
  );
}
