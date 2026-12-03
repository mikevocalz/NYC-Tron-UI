import * as ReactNative from "react-native";
import { useReducer, useRef, type ReactElement } from "react";
import { View } from "react-native";
import { chartGeometry, chartSummary } from "./chart-geometry.ts";
import { toNativeChartProps, type NativeChartProps } from "./NativeChart.types.ts";

type Factory = (tag: string, props: object, ...children: unknown[]) => ReactElement;
const create = (ReactNative as unknown as { unstable_createElement?: Factory }).unstable_createElement;
const svg = (tag: string, props: object, ...children: unknown[]) => create!(tag, { ...props, children: children.length > 1 ? children : children[0] });

/**
 * Browser build: the same validated series, kinds and theme colors as the
 * Swift Charts and Compose views, drawn as SVG. The chart is one labelled
 * image with the same spoken summary the native views build.
 */
export function NativeChart(props: NativeChartProps) {
  if (typeof create !== "function") throw new Error("NativeChart's browser build needs react-native-web");
  const wire = toNativeChartProps(props);
  const height = props.height ?? 240;
  // Measured width for a stretching chart; a ref plus a re-render, no app state.
  const measured = useRef(320);
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const width = props.width ?? measured.current;
  const g = chartGeometry(wire, width, height);
  const summary = chartSummary(wire);
  const text = (x: number, y: number, value: string, anchor: string, key: string) =>
    svg("text", { key, x, y, fill: wire.labelColor, fontSize: 11, textAnchor: anchor, dominantBaseline: "middle" }, value);
  return <View style={{ height, width: props.width, alignSelf: props.width === undefined ? "stretch" : undefined }}
    onLayout={event => {
      const next = Math.max(120, Math.round(event.nativeEvent.layout.width));
      if (props.width === undefined && next !== measured.current) { measured.current = next; rerender(); }
    }}>
    {svg("svg", { width, height, role: "img", "aria-label": summary, viewBox: `0 0 ${width} ${height}` },
      svg("g", { "aria-hidden": true },
        ...g.yTicks.map(t => svg("line", { key: `g${t.value}`, x1: g.left, x2: g.right, y1: t.y, y2: t.y, stroke: wire.gridColor, strokeWidth: 1 })),
        svg("line", { key: "xa", x1: g.left, x2: g.right, y1: g.bottom, y2: g.bottom, stroke: wire.axisColor, strokeWidth: 1 }),
        svg("line", { key: "ya", x1: g.left, x2: g.left, y1: g.top, y2: g.bottom, stroke: wire.axisColor, strokeWidth: 1 }),
        ...g.yTicks.map(t => text(g.left - 6, t.y, t.label, "end", `t${t.value}`)),
        ...g.xTicks.map(t => text(t.x, g.bottom + 14, t.label, "middle", `x${t.value}`)),
        ...g.series.flatMap(s => wire.kind === "column"
          ? s.columns.map(c => svg("rect", { key: `${s.id}-${c.x}`, x: c.x, y: c.y, width: c.width, height: c.height, fill: s.color }))
          : [
            ...(wire.kind === "area" ? [svg("polygon", { key: `${s.id}-a`, points: s.area, fill: s.color, fillOpacity: 0.25 })] : []),
            svg("polyline", { key: `${s.id}-l`, points: s.line, fill: "none", stroke: s.color, strokeWidth: 2 }),
          ]),
        wire.yAxisLabel ? text(4, g.top - 10, wire.yAxisLabel, "start", "yl") : null,
        wire.xAxisLabel ? text(g.right, height - 6, wire.xAxisLabel, "end", "xl") : null,
      ))}
  </View>;
}
