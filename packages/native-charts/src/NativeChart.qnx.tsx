import { useReducer } from "react";
import { View } from "react-native";
import Svg, { Circle, Line, Polygon, Polyline, Rect, Text } from "react-native-svg";
import { chartGeometry, chartSummary } from "./chart-geometry.ts";
import { toNativeChartProps, type NativeChartProps } from "./NativeChart.types.ts";

/** The QNX host mounts these SVG elements through Qt Quick's RNSVG renderer. */
export function NativeChart(props: NativeChartProps) {
  const [measured, measure] = useReducer((_: number, width: number) => width, 320);
  const width = props.width ?? measured;
  const height = props.height ?? 240;
  if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
    throw new RangeError("Invalid native chart size");
  }
  const wire = toNativeChartProps(props);
  const g = chartGeometry(wire, width, height);
  const label = { fill: wire.labelColor, fontSize: 11 };
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={chartSummary(wire)}
      style={{ height, width: props.width, alignSelf: props.width === undefined ? "stretch" : undefined }}
      onLayout={event => {
        const next = Math.round(event.nativeEvent.layout.width);
        if (props.width === undefined && next > 0 && next !== measured) measure(next);
      }}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} accessible={false}>
        {g.yTicks.map(t =>
          <Line key={`grid-${t.value}`} x1={g.left} y1={t.y} x2={g.right} y2={t.y} stroke={wire.gridColor} />)}
        <Line x1={g.left} y1={g.bottom} x2={g.right} y2={g.bottom} stroke={wire.axisColor} />
        <Line x1={g.left} y1={g.top} x2={g.left} y2={g.bottom} stroke={wire.axisColor} />
        {g.yTicks.map(t =>
          <Text key={`y-${t.value}`} x={g.left - 6} y={t.y + 4} textAnchor="end" {...label}>{t.label}</Text>)}
        {g.xTicks.map(t =>
          <Text key={`x-${t.value}`} x={t.x} y={g.bottom + 15} textAnchor="middle" {...label}>{t.label}</Text>)}
        {g.series.flatMap(s => {
          if (wire.kind === "column") {
            return s.columns.map((column, index) =>
              <Rect key={`bar-${s.id}-${index}`} {...column} fill={s.color} />);
          }
          if (!s.line) return [];
          if (s.columns.length === 1) {
            const [x, y] = s.line.split(",").map(Number);
            return [<Circle key={`point-${s.id}`} cx={x} cy={y} r={3} fill={s.color} />];
          }
          const line = <Polyline key={`line-${s.id}`} points={s.line} fill="none" stroke={s.color} strokeWidth={2} />;
          return wire.kind === "area"
            ? [<Polygon key={`area-${s.id}`} points={s.area} fill={s.color} fillOpacity={0.25} />, line]
            : [line];
        })}
        {wire.yAxisLabel ? <Text x={4} y={g.top - 8} {...label}>{wire.yAxisLabel}</Text> : null}
        {wire.xAxisLabel ? <Text x={g.right} y={height - 3} textAnchor="end" {...label}>{wire.xAxisLabel}</Text> : null}
      </Svg>
    </View>
  );
}
