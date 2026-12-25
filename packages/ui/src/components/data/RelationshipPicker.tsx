import { useId } from "react";
import { Text, View } from "react-native";
import { Button } from "../Button.tsx";
import { TextField } from "../TextField.tsx";
import { toggleRelatedId } from "./dashboard-actions-model.ts";

export interface RelationshipOption {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
  readonly disabled?: boolean;
}

export interface RelationshipPickerProps {
  label: string;
  options: readonly RelationshipOption[];
  /** Selection remains valid when a result page no longer shows a selected ID. */
  selectedIds: readonly string[];
  onSelectionChange: (ids: readonly string[]) => void;
  query: string;
  onQueryChange: (query: string) => void;
  maxSelections?: number;
  pending?: boolean;
  error?: string;
  disabled?: boolean;
  emptyLabel?: string;
  pendingLabel?: string;
  searchLabel?: string;
  selectLabel?: (option: RelationshipOption, selected: boolean) => string;
}

/** Selection surface only. The app filters, authorizes, and persists relationships. */
export function RelationshipPicker({
  label, options, selectedIds, onSelectionChange, query, onQueryChange, maxSelections, pending,
  error, disabled = false, emptyLabel = "No matching records", pendingLabel = "Loading records",
  searchLabel = "Find records", selectLabel,
}: RelationshipPickerProps) {
  const inputId = useId();
  const selected = new Set(selectedIds);
  return <View accessibilityLabel={label} {...{ className: "gap-2" }}>
    <TextField id={inputId} label={label + ": " + searchLabel} editable={!disabled} value={query}
      onChangeText={onQueryChange} returnKeyType="search"/>
    {error ? <Text role="alert" {...{ className: "text-danger" }}>{error}</Text>
      : pending ? <Text role="status" accessibilityLiveRegion="polite" {...{ className: "text-text-muted" }}>{pendingLabel}</Text>
      : !options.length ? <Text role="status" {...{ className: "text-text-muted" }}>{emptyLabel}</Text>
      : <View role="list" accessibilityLabel={label} {...{ className: "gap-2" }}>
        {options.map(option => {
          const checked = selected.has(option.id);
          const action = selectLabel?.(option, checked) ?? (checked ? "Remove " : "Select ") + option.label;
          return <View key={option.id} role="listitem" {...{ className: "gap-1 rounded-control border border-border p-2" }}>
            <Text {...{ className: "text-text" }}>{option.label}</Text>
            {option.description ? <Text {...{ className: "text-sm text-text-muted" }}>{option.description}</Text> : null}
            {/* Native reads the selected trait; on web Button drops it and the Select/Remove label says the state. */}
            <Button title={action} variant="secondary" accessibilityState={{ selected: checked }}
              disabled={disabled || option.disabled || (!checked && maxSelections !== undefined && selected.size >= maxSelections)}
              onPress={() => {
                if (disabled || option.disabled) return;
                const next = toggleRelatedId(selectedIds, option.id, maxSelections);
                if (next !== selectedIds) onSelectionChange(next);
              }}/>
          </View>;
        })}
      </View>}
  </View>;
}
