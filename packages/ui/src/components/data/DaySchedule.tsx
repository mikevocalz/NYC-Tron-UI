// Adapted from Starter packages/ui/scheduling/AdminSchedule.tsx (PR #94, MIT).
// See THIRD_PARTY_NOTICES.md. No booking service, host CSS or date picker is imported.
import type { ReactNode } from "react";
import { ScrollView, Text, View, type ViewProps } from "react-native";
import { Button } from "../Button.tsx";
import { ErrorMessage } from "../feedback/ErrorMessage.tsx";
import { joinClasses } from "../styles.ts";
import { dayScheduleModel, formatScheduleMinute, type DayScheduleEntry } from "./day-schedule-model.ts";

export type { DayScheduleEntry } from "./day-schedule-model.ts";

export interface DayScheduleLabels {
  refresh?: string;
  loading?: string;
  empty?: string;
  incomplete?: string;
  timeline?: string;
}

export interface DayScheduleProps extends Omit<ViewProps, "children" | "role"> {
  title: string;
  description?: string;
  entries: readonly DayScheduleEntry[];
  /** Date and view controls. The host owns the selected day and its time zone. */
  controls?: ReactNode;
  /** Agenda fits narrow panes. Timeline scrolls by resource and is read-only. */
  presentation?: "agenda" | "timeline";
  /** Optional host link/button for a record. Rendered in the agenda only. */
  renderEntryAction?: (entry: DayScheduleEntry) => ReactNode;
  onRefresh?: () => void;
  loading?: boolean;
  error?: string;
  /** The host did not receive every entry, for example after hitting a page limit. */
  truncated?: boolean;
  labels?: DayScheduleLabels;
  formatTime?: (localMinute: number) => string;
  className?: string;
}

const minuteHeight = 1;
const resourceWidth = 216;
const classProps = (className: string | undefined) => ({ className });

function EntryText({ entry, formatTime }: { entry: DayScheduleEntry; formatTime: (minute: number) => string }) {
  return <>
    <Text {...classProps("font-semibold text-text")}>{entry.title}</Text>
    <Text {...classProps("text-sm text-text-muted")}>{formatTime(entry.startMinute)}{"–"}{formatTime(entry.endMinute)}</Text>
    {entry.status ? <Text {...classProps("text-sm text-text")}>{entry.status}</Text> : null}
  </>;
}

/** A read-only schedule for a single, app-selected day. */
export function DaySchedule({
  title, description, entries, controls, presentation = "agenda", renderEntryAction, onRefresh,
  loading = false, error, truncated = false, labels, formatTime = formatScheduleMinute, className, ...rest
}: DayScheduleProps) {
  const { resources, startHour, endHour, omitted } = dayScheduleModel(entries);
  const wait = loading && !error;
  const showRows = !wait && !error && resources.length > 0;
  const height = (endHour - startHour) * 60 * minuteHeight;
  const hours = Array.from({ length: endHour - startHour }, (_, i) => i + startHour);
  return <View {...rest} role="region" accessibilityLabel={title} accessibilityState={{ busy: wait }}
    {...classProps(joinClasses("w-full gap-3 rounded-card border border-border bg-surface-raised p-4", className))}>
    <View {...classProps("flex-row flex-wrap items-center justify-between gap-3")}>
      <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 0 }}>
        <Text role="heading" {...classProps("text-lg font-semibold text-text")}>{title}</Text>
        {description ? <Text {...classProps("text-sm text-text-muted")}>{description}</Text> : null}
      </View>
      {controls || onRefresh ? <View {...classProps("max-w-full flex-row flex-wrap items-center gap-2")}>
        {controls}
        {onRefresh ? <Button title={labels?.refresh ?? "Refresh"} variant="secondary" disabled={wait} onPress={onRefresh}/> : null}
      </View> : null}
    </View>
    {error ? <ErrorMessage message={error}/> : null}
    {!error && (truncated || omitted > 0) ? <Text role="status" accessibilityLiveRegion="polite"
      {...classProps("text-sm font-medium text-text")}>{labels?.incomplete ?? "Some entries are not shown."}</Text> : null}
    {wait ? <Text role="status" accessibilityLiveRegion="polite">{labels?.loading ?? "Loading schedule…"}</Text> : null}
    {!wait && !error && !resources.length ? <Text role="status" accessibilityLiveRegion="polite"
      {...classProps("text-sm text-text-muted")}>{labels?.empty ?? "No entries for this day."}</Text> : null}
    {showRows && presentation === "agenda" ? resources.map(resource => (
      <View key={resource.id} {...classProps("gap-2")}>
        <Text role="heading" {...classProps("font-semibold text-text")}>{resource.label}</Text>
        {resource.timeZone ? <Text {...classProps("text-sm text-text-muted")}>{resource.timeZone}</Text> : null}
        <View role="list" accessibilityLabel={resource.label} {...classProps("gap-2")}>
          {resource.entries.map(entry => <View key={entry.id} role="listitem"
            {...classProps("gap-1 rounded-control border border-border bg-surface-sunken p-3")}>
            <EntryText entry={entry} formatTime={formatTime}/>
            {renderEntryAction?.(entry)}
          </View>)}
        </View>
      </View>
    )) : null}
    {showRows && presentation === "timeline" ? (
      <ScrollView horizontal keyboardShouldPersistTaps="handled"
        {...{ tabIndex: 0, role: "region" }}
        accessibilityLabel={labels?.timeline ?? "Schedule timeline"} style={{ maxWidth: "100%" }}>
        <View style={{ flexDirection: "row" }}>
          <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ width: 60 }}>
            <View style={{ height: 56 }}/>
            <View style={{ height }}>
              {hours.map((hour, i) => <Text key={hour} style={{ position: "absolute", top: i * 60 * minuteHeight }}
                {...classProps("text-xs text-text-muted")}>{formatTime(hour * 60)}</Text>)}
            </View>
          </View>
          {resources.map(resource => <View key={resource.id} style={{ width: resourceWidth }}>
            <View style={{ height: 56 }} {...classProps("justify-center border-b border-border px-2")}>
              <Text role="heading" numberOfLines={1} {...classProps("font-semibold text-text")}>{resource.label}</Text>
              {resource.timeZone ? <Text numberOfLines={1} {...classProps("text-sm text-text-muted")}>{resource.timeZone}</Text> : null}
            </View>
            <View role="list" accessibilityLabel={resource.label} style={{ height }} {...classProps("border-s border-border")}>
              {hours.map((hour, i) => <View key={hour} aria-hidden importantForAccessibility="no"
                style={{ position: "absolute", top: i * 60 * minuteHeight, width: "100%" }}
                {...classProps("border-t border-border")}/>)}
              {resource.entries.map(entry => <View key={entry.id} role="listitem" accessible
                accessibilityLabel={[entry.title, formatTime(entry.startMinute) + "–" + formatTime(entry.endMinute), entry.status].filter(Boolean).join(", ")}
                style={{
                  position: "absolute",
                  top: (entry.startMinute - startHour * 60) * minuteHeight,
                  height: (entry.endMinute - entry.startMinute) * minuteHeight,
                  start: `${entry.lane * 100 / entry.laneCount}%`,
                  width: `${100 / entry.laneCount}%`,
                }} {...classProps("overflow-hidden rounded-control border border-border bg-surface-sunken px-1")}>
                <EntryText entry={entry} formatTime={formatTime}/>
              </View>)}
            </View>
          </View>)}
        </View>
      </ScrollView>
    ) : null}
  </View>;
}
