import { useEffect, useRef } from "react";
import { LineChart } from "echarts/charts";
import { AriaComponent, GridComponent, LegendComponent, MarkAreaComponent, MarkLineComponent, TooltipComponent } from "echarts/components";
import { init, use as registerCharts } from "echarts/core";
import { SVGRenderer } from "echarts/renderers";
import type { EChartsOption } from "echarts";
import type { DollarObservation } from "../lib/dollar";
import { getPeriodLabel, toElapsedDayPoints, type DollarPeriodResult } from "../lib/dollar-comparison";

registerCharts([LineChart, AriaComponent, GridComponent, LegendComponent, MarkAreaComponent, MarkLineComponent, TooltipComponent, SVGRenderer]);
const months = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

type ChartResult =
  | { mode: "single"; observations: DollarObservation[] }
  | { mode: "comparison"; periods: DollarPeriodResult[] };

export default function IndicatorChart({ result, indicator, inflationTarget, inflationTargetHorizon }: { result: ChartResult; indicator: "dollar" | "uf" | "ipc"; inflationTarget?: number | [number, number]; inflationTargetHorizon?: "december" | "continuous" }) {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const chart = init(container.current!, undefined, { renderer: "svg" });
    const unit = indicator === "ipc" ? "%" : indicator === "uf" ? "CLP/UF" : "CLP/USD";
    let option: EChartsOption;
    if (result.mode === "single") {
      const label = indicator === "ipc" ? "IPC en doce meses" : indicator === "uf" ? "UF" : "Dólar observado";
      const targetSuffix = inflationTargetHorizon === "december" ? ` (diciembre ${result.observations[0]?.indexDateString.slice(-4)})` : "";
      option = {
        aria: {
          enabled: true,
          label: indicator === "ipc" ? { description: `${label} (%). ${result.observations.map((item) =>
            `${months[Number(item.indexDateString.slice(3, 5)) - 1]}: ${Number(item.value)} %`,
          ).join("; ")}` } : undefined,
        },
        media: indicator === "ipc" ? [
          { query: { maxWidth: 600 }, option: { xAxis: { axisLabel: { formatter: (value: string | number) => String(value).slice(0, 3), rotate: 55 } } } },
          { option: { xAxis: { axisLabel: { formatter: "{value}", rotate: 35 } } } },
        ] : undefined,
        tooltip: { trigger: "axis", formatter: indicator === "ipc" ? (params) => {
          const point = Array.isArray(params) ? params[0] : params;
          return `<span role="tooltip">${point.name}: ${(point.value as number[])[1]} %</span>`;
        } : `<span role="tooltip">{b}: {c} ${unit}</span>` },
        xAxis: {
          type: "category", data: indicator === "ipc" ? months : result.observations.map((item) => item.indexDateString),
          axisLabel: indicator === "ipc" ? { interval: 0, rotate: 35 } : undefined,
        },
        yAxis: {
          type: "value", name: unit,
          dataMax: indicator === "ipc" && Array.isArray(inflationTarget) ? inflationTarget[1] : undefined,
        },
        series: [{ name: `${label} (${unit})`, type: "line", data: result.observations.map((item) =>
          indicator === "ipc" ? [Number(item.indexDateString.slice(3, 5)) - 1, Number(item.value)] : Number(item.value),
        ), markLine: indicator === "ipc" && typeof inflationTarget === "number" ? {
          silent: true, symbol: "none", data: [{ yAxis: inflationTarget }],
          label: { formatter: `Meta de inflación: {c} %${targetSuffix}`, position: "insideEndTop" },
        } : undefined, markArea: indicator === "ipc" && Array.isArray(inflationTarget) ? {
          silent: true, data: [[{ yAxis: inflationTarget[0] }, { yAxis: inflationTarget[1] }]],
          label: { position: "inside", color: "#172b3a", textBorderWidth: 0, formatter: `Meta de inflación: ${inflationTarget[0]}–${inflationTarget[1]} %${targetSuffix || " (vigencia continua)"}` },
        } : undefined }],
      };
    } else {
      const points = result.periods.map(({ period, observations }) => toElapsedDayPoints(period, observations));
      const labels = result.periods.map(({ period }, index) => getPeriodLabel(period, index));
      option = {
        aria: {
          enabled: true,
          label: { description: `Comparación ${indicator === "uf" ? "de la UF" : "del dólar observado"} (${unit}). ${points.map((data, index) =>
            `${labels[index]}: ${data.map(({ name, value }) => `Día ${value[0]}, ${name}: ${value[1]} ${unit}`).join("; ") || "Sin datos"}`,
          ).join(". ")}` },
        },
        legend: { top: 0, type: "scroll" },
        grid: { top: 75, bottom: 65, left: 65, right: 30 },
        tooltip: {
          trigger: "axis",
          formatter: (params) => {
            // Usamos los puntos originales, no fechas calculadas desde la posición del cursor.
            const tooltip = document.createElement("div");
            tooltip.setAttribute("role", "tooltip");
            for (const item of Array.isArray(params) ? params : [params]) {
              const index = item.seriesIndex!;
              const point = points[index][item.dataIndex];
              const line = document.createElement("div");
              line.textContent = `${labels[index]} — ${point.name}: ${point.value[1]} ${unit}`;
              tooltip.append(line);
            }
            return tooltip;
          },
        },
        xAxis: {
          type: "value", min: 0, minInterval: 1,
          name: "Días transcurridos", nameLocation: "middle", nameGap: 35,
          axisLabel: { formatter: "Día {value}" },
        },
        yAxis: { type: "value", name: unit },
        series: points.map((data, index) => ({
          name: labels[index], type: "line", data,
          // Conservamos identidad visual incluso cuando solo un período contiene datos.
          color: index === 0 ? "#2563eb" : "#b45309",
          lineStyle: { type: index === 0 ? "solid" : "dashed", width: 2 },
          symbol: index === 0 ? "circle" : "diamond", symbolSize: 8,
        })),
      };
    }
    chart.setOption(option);
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(container.current!);
    return () => {
      observer.disconnect();
      chart.dispose();
    };
  }, [result, indicator, inflationTarget, inflationTargetHorizon]);
  return <div ref={container} style={{ height: 360 }} />;
}
