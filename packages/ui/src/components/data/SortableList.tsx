import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { Button } from "../Button.tsx";
import { joinClasses } from "../styles.ts";
import { useLocalStore } from "../useLocalStore.ts";
import { moveById } from "./dashboard-actions-model.ts";

export interface SortableItem {
  readonly id: string;
  readonly label: string;
  readonly content?: ReactNode;
}

export interface SortableListProps {
  label: string;
  items: readonly SortableItem[];
  onChange: (items: readonly SortableItem[]) => void;
  disabled?: boolean;
  className?: string;
  moveUpLabel?: string;
  moveDownLabel?: string;
  moveAnnouncement?: (item: SortableItem, position: number, total: number) => string;
}

/** A controlled list with explicit touch and keyboard reorder actions. */
export function SortableList({
  label, items, onChange, disabled = false, className, moveUpLabel = "Move up", moveDownLabel = "Move down",
  moveAnnouncement,
}: SortableListProps) {
  const [message, announcement] = useLocalStore(() => "");
  const move = (item: SortableItem, delta: -1 | 1) => {
    if (disabled) return;
    const next = moveById(items, item.id, delta);
    if (next === items) return;
    const position = next.findIndex(row => row.id === item.id) + 1;
    onChange(next);
    announcement.set(moveAnnouncement?.(item, position, next.length) ?? item.label + " moved to position " + position + " of " + next.length);
  };
  return <View {...{ className: joinClasses("gap-2", className) }}>
    <View role="list" accessibilityLabel={label} {...{ className: "gap-2" }}>
      {items.map((item, index) => <View key={item.id} role="listitem"
        {...{ className: "flex-row flex-wrap items-center justify-between gap-2 rounded-control border border-border p-2" }}>
        <View {...{ className: "min-w-0 flex-1 gap-1" }}>
          <Text {...{ className: "text-text" }}>{item.label}</Text>
          {item.content}
        </View>
        <View {...{ className: "flex-row flex-wrap gap-2" }}>
          <Button variant="secondary" title={moveUpLabel} accessibilityLabel={moveUpLabel + ": " + item.label}
            disabled={disabled || index === 0} onPress={() => move(item, -1)}/>
          <Button variant="secondary" title={moveDownLabel} accessibilityLabel={moveDownLabel + ": " + item.label}
            disabled={disabled || index === items.length - 1} onPress={() => move(item, 1)}/>
        </View>
      </View>)}
    </View>
    <Text role="status" accessibilityLiveRegion="polite" {...{ className: "text-sm text-text-muted" }}>{message}</Text>
  </View>;
}
