// Adapted from Starter packages/ui/scheduling/layout.ts (PR #94, MIT).
// See THIRD_PARTY_NOTICES.md.
export interface DayScheduleEntry {
  id: string;
  resourceId: string;
  resourceLabel: string;
  title: string;
  /** Minutes on the resource's local wall clock, supplied by the caller. */
  startMinute: number;
  endMinute: number;
  status?: string;
  timeZone?: string;
}
export interface PlacedEntry extends DayScheduleEntry {
  lane: number;
  laneCount: number;
}

interface Resource {
  id: string;
  label: string;
  timeZone?: string;
  entries: PlacedEntry[];
}

function placeEntries(entries: readonly DayScheduleEntry[]): PlacedEntry[] {
  const ordered = [...entries].sort((a, b) =>
    a.startMinute - b.startMinute || b.endMinute - a.endMinute || (a.id < b.id ? -1 : 1));
  const result: PlacedEntry[] = [];
  let groupStart = 0;
  let groupEnd = -1;
  const laneEnds: number[] = [];
  function flush() {
    for (let i = groupStart; i < result.length; i++) result[i]!.laneCount = laneEnds.length;
    groupStart = result.length;
    laneEnds.length = 0;
    groupEnd = -1;
  }
  for (const entry of ordered) {
    if (entry.startMinute >= groupEnd) flush();
    const free = laneEnds.findIndex(end => end <= entry.startMinute);
    const lane = free < 0 ? laneEnds.length : free;
    laneEnds[lane] = entry.endMinute;
    groupEnd = Math.max(groupEnd, entry.endMinute);
    result.push({ ...entry, lane, laneCount: 1 });
  }
  flush();
  return result;
}

export function dayScheduleModel(entries: readonly DayScheduleEntry[]) {
  const groups = new Map<string, { label: string; timeZone?: string; entries: DayScheduleEntry[]; ids: Set<string> }>();
  let startHour = 8;
  let endHour = 20;
  let omitted = 0;
  for (const entry of entries) {
    const group = groups.get(entry.resourceId);
    if (!entry.id.trim() || !entry.resourceId.trim() || !entry.resourceLabel.trim() || !entry.title.trim() ||
        !Number.isInteger(entry.startMinute) || !Number.isInteger(entry.endMinute) ||
        entry.startMinute < 0 || entry.endMinute > 1440 || entry.endMinute <= entry.startMinute ||
        group?.ids.has(entry.id) || (group && (group.label !== entry.resourceLabel || group.timeZone !== entry.timeZone))) {
      omitted++;
      continue;
    }
    const target = group ?? { label: entry.resourceLabel, timeZone: entry.timeZone, entries: [], ids: new Set<string>() };
    if (!group) groups.set(entry.resourceId, target);
    target.ids.add(entry.id);
    target.entries.push(entry);
    startHour = Math.min(startHour, Math.floor(entry.startMinute / 60));
    endHour = Math.max(endHour, Math.ceil(entry.endMinute / 60));
  }
  const resources: Resource[] = [...groups].map(([id, group]) =>
    ({ id, label: group.label, timeZone: group.timeZone, entries: placeEntries(group.entries) }));
  return { resources, startHour, endHour, omitted };
}

export function formatScheduleMinute(minute: number): string {
  return String(Math.floor(minute / 60)).padStart(2, "0") + ":" + String(minute % 60).padStart(2, "0");
}
