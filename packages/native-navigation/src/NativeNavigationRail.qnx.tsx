import { Pressable, ScrollView, Text } from "react-native";
import { defaultIndicatorColor, resolveRailDimensions, validateNavigationItems } from "./navigation-model.js";
import type { NativeRailProps } from "./NativeNavigationRail.types.js";

/** The shell positions the rail and the router confirms each selection. */
export function NativeNavigationRail({
  items, selectedId, onSelectionChange, expanded = false, enabled = true,
  width, height, activeColor, foregroundColor, backgroundColor, indicatorColor,
}: NativeRailProps) {
  validateNavigationItems(items, selectedId);
  const dimensions = resolveRailDimensions(expanded, width, height);
  const indicator = indicatorColor ?? defaultIndicatorColor(activeColor);
  return (
    <ScrollView accessibilityRole="tablist"
      style={{ ...dimensions, flexGrow: 0, flexShrink: 0, backgroundColor }}
      contentContainerStyle={{ flexGrow: 1, justifyContent: "center", gap: 6, padding: 8 }}>
      {items.map(item => {
        const selected = item.id === selectedId;
        const disabled = !enabled || !!item.disabled;
        const color = selected ? activeColor ?? foregroundColor : foregroundColor;
        return (
          <Pressable key={item.id} accessibilityRole="tab" accessibilityLabel={item.label}
            accessibilityState={{ selected, disabled }} disabled={disabled} focusable={!disabled}
            onPress={() => { if (!disabled && !selected) onSelectionChange(item.id); }}
            style={({ pressed }) => ({
              minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center",
              flexDirection: expanded ? "row" : "column", gap: 6, paddingHorizontal: 8,
              borderRadius: 9999, backgroundColor: selected ? indicator : undefined,
              opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
            })}>
            <Text aria-hidden style={{ fontSize: 20, color, fontWeight: selected ? "700" : "400" }}>
              {item.glyph || Array.from(item.label.trim())[0]}
            </Text>
            {expanded ? <Text numberOfLines={1} style={{ flexShrink: 1, color }}>{item.label}</Text> : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
