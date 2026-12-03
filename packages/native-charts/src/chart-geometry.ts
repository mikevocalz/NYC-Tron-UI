import type { NativeChartWireProps } from "./NativeChart.types.ts";

export interface ChartTick { value: number; label: string; x: number; y: number }
export interface ChartSeriesGeometry {
  id: string; color: string;
  /** SVG points for the line. */
  line: string;
  /** SVG points for the filled area down to the baseline. */
  area: string;
  columns: { x: number; y: number; width: number; height: number }[];
}
export interface ChartGeometry {
  left: number; right: number; top: number; bottom: number;
  xTicks: ChartTick[]; yTicks: ChartTick[]; series: ChartSeriesGeometry[];
}

const format = (value: number) => Number.isInteger(value) ? String(value) : value.toFixed(Math.abs(value) < 1 ? 2 : 1);

/** Pure layout for the browser chart: plot bounds, ticks and marks in pixels. */
export function chartGeometry(wire: NativeChartWireProps, width: number, height: number): ChartGeometry {
  const left = 40, right = Math.max(left + 20, width - 12), top = wire.yAxisLabel ? 24 : 12, bottom = Math.max(top + 20, height - 30);
  const points = wire.series.flatMap(s => s.points);
  const xs = points.map(p => p.x), ys = points.map(p => p.y);
  let xMin = xs.length ? Math.min(...xs) : 0, xMax = xs.length ? Math.max(...xs) : 1;
  let yMin = Math.min(0, ...ys), yMax = Math.max(0, ...ys);
  if (xMax === xMin) { xMin -= 1; xMax += 1; }
  if (yMax === yMin) yMax = yMin + 1;
  // Round ticks: a 1, 2 or 5 step that covers the data in about four intervals.
  const raw = (yMax - yMin) / 4, magnitude = 10 ** Math.floor(Math.log10(raw));
  const yStep = [1, 2, 5, 10].map(f => f * magnitude).find(step => step >= raw)!;
  yMin = Math.floor(yMin / yStep) * yStep; yMax = Math.ceil(yMax / yStep) * yStep;
  const columnSlots = Math.max(1, new Set(xs).size);
  // Columns sit inside the plot: pad the x range by half a slot on each side.
  if (wire.kind === "column") { const pad = (xMax - xMin) / Math.max(1, columnSlots - 1) / 2 || 0.5; xMin -= pad; xMax += pad; }
  const sx = (x: number) => left + (x - xMin) / (xMax - xMin) * (right - left);
  const sy = (y: number) => bottom - (y - yMin) / (yMax - yMin) * (bottom - top);
  const yTicks = Array.from({ length: Math.round((yMax - yMin) / yStep) + 1 }, (_, i) => {
    const value = Number((yMin + yStep * i).toPrecision(12));
    return { value, label: format(value), x: left, y: sy(value) };
  });
  const xValues = [...new Set(xs)].sort((a, b) => a - b);
  const step = Math.max(1, Math.ceil(xValues.length / 6));
  const xTicks = xValues.filter((_, i) => i % step === 0).map(value => ({ value, label: format(value), x: sx(value), y: bottom }));
  const groups = Math.max(1, wire.series.length);
  const slot = (right - left) / columnSlots;
  const barWidth = Math.max(2, slot * 0.7 / groups);
  const baseline = sy(Math.max(yMin, Math.min(0, yMax)));
  const series = wire.series.map((s, index) => {
    const line = s.points.map(p => `${sx(p.x)},${sy(p.y)}`).join(" ");
    const area = s.points.length ? `${sx(s.points[0]!.x)},${baseline} ${line} ${sx(s.points[s.points.length - 1]!.x)},${baseline}` : "";
    const columns = s.points.map(p => {
      const y = sy(p.y);
      return { x: sx(p.x) - groups * barWidth / 2 + index * barWidth, y: Math.min(y, baseline), width: barWidth, height: Math.abs(baseline - y) };
    });
    return { id: s.id, color: s.color, line, area, columns };
  });
  return { left, right, top, bottom, xTicks, yTicks, series };
}

/** Integers print bare; other values round to two decimals without trailing zeros (TronChartSummary.number). */
export function summaryNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  if (Number.isInteger(rounded)) return String(rounded);
  return rounded.toFixed(2).replace(/0+$/, "");
}

/**
 * The spoken summary, worded exactly as ios/TronChartSummary.swift and the
 * Android TronChartSummary.kt build it:
 * "<Kind> chart. X axis: <x>. Y axis: <y>. <label>: <n> points, from <min> to <max>."
 */
export function chartSummary(wire: NativeChartWireProps): string {
  const parts = [(wire.kind === "column" ? "Column" : wire.kind === "area" ? "Area" : "Line") + " chart"];
  if (wire.xAxisLabel) parts.push("X axis: " + wire.xAxisLabel);
  if (wire.yAxisLabel) parts.push("Y axis: " + wire.yAxisLabel);
  if (!wire.series.length) parts.push("No data");
  for (const entry of wire.series) {
    const ys = entry.points.map(p => p.y);
    parts.push(ys.length
      ? `${entry.label}: ${ys.length} ${ys.length === 1 ? "point" : "points"}, from ${summaryNumber(Math.min(...ys))} to ${summaryNumber(Math.max(...ys))}`
      : `${entry.label}: no points`);
  }
  return parts.join(". ") + ".";
}
