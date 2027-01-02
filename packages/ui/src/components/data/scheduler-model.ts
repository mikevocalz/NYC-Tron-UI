export type SchedulerView = "day" | "week";
export type SchedulerResizeEdge = "start" | "end";

export interface SchedulerResource {
  id: string;
  label: string;
  avatarUrl?: string;
  /** Optional semantic accent token supplied by the host theme. */
  accent?: string;
  disabled?: boolean;
}

export interface SchedulerEvent {
  id: string;
  resourceId: string;
  title: string;
  /** Absolute instants. Never replace these with naive local date strings. */
  start: Date;
  end: Date;
  kind?: string;
  /** Optional host-provided presentation metadata; booking policy stays host-owned. */
  status?: string;
  recurrenceLabel?: string;
  conflict?: boolean;
  disabled?: boolean;
  movable?: boolean;
  resizable?: boolean;
}

export interface SchedulerDay {
  /** An instant on the displayed civil date. */
  dayStart: Date;
  /**
   * IANA zone used to lay out and label this schedule, or "local" for the
   * device zone. On runtimes without `Intl` (Hermes built without Intl, as on
   * react-native-qnx) only "UTC" and the device zone can be honored; any
   * other zone is laid out in the device zone.
   */
  timeZone: string;
  startHour: number;
  endHour: number;
  resources: readonly SchedulerResource[];
  events: readonly SchedulerEvent[];
}

export interface SchedulerColumn {
  id: string;
  label: string;
  resource?: SchedulerResource;
}

export interface SchedulerEventPlacement {
  event: SchedulerEvent;
  lane: number;
  laneCount: number;
}

export interface SchedulerEventRect {
  top: number;
  height: number;
  leftFraction: number;
  widthFraction: number;
}

export interface SchedulerColumnGeometry {
  columnWidth: number;
  contentWidth: number;
  visibleColumns: number;
  overflows: boolean;
}

export interface SchedulerBounds {
  startHour: number;
  endHour: number;
}

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 1440;
const MS_PER_MINUTE = 60_000;
const MIN_EVENT_HEIGHT = 24;
const LANE_GAP_FRACTION = 0.02;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/**
 * `SchedulerDay.timeZone` value for the device's own zone. Pass it when the
 * schedule follows the host clock rather than a named IANA zone.
 */
export const SCHEDULER_LOCAL_TIME_ZONE = "local";

/**
 * True when the runtime has `Intl.DateTimeFormat`. Hermes built with
 * HERMES_ENABLE_INTL=OFF (the Marathon R1 and other react-native-qnx images)
 * has no global `Intl` at all.
 */
export function hasIntlDateTimeFormat(): boolean {
  return typeof Intl !== "undefined" && typeof Intl.DateTimeFormat === "function";
}

/**
 * Wall-clock parts of an instant in a zone. Without Intl, "UTC" reads the UTC
 * getters and every other zone, "local" included, reads the device's local
 * getters: a named IANA zone is then treated as the device zone, because the
 * runtime has no time zone database to convert with.
 */
function zonedParts(instant: Date, timeZone: string) {
  if (!Number.isFinite(instant.getTime())) throw new RangeError("Invalid event instant");
  if (!hasIntlDateTimeFormat()) {
    return timeZone === "UTC"
      ? {
        year: instant.getUTCFullYear(), month: instant.getUTCMonth() + 1, day: instant.getUTCDate(),
        hour: instant.getUTCHours(), minute: instant.getUTCMinutes(), weekday: instant.getUTCDay(),
      }
      : {
        year: instant.getFullYear(), month: instant.getMonth() + 1, day: instant.getDate(),
        hour: instant.getHours(), minute: instant.getMinutes(), weekday: instant.getDay(),
      };
  }
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timeZone === SCHEDULER_LOCAL_TIME_ZONE ? undefined : timeZone,
    year: "numeric", month: "2-digit", day: "2-digit",
    weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(instant);
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === type)?.value ?? "";
  const weekday = WEEKDAYS.indexOf(read("weekday") as typeof WEEKDAYS[number]);
  return {
    year: Number(read("year")), month: Number(read("month")), day: Number(read("day")),
    hour: Number(read("hour")), minute: Number(read("minute")), weekday,
  };
}

/** Wall-clock minutes since midnight in an IANA zone; uses Intl's DST database. */
export function zonedMinutesOfDay(instant: Date, timeZone: string): number {
  const parts = zonedParts(instant, timeZone);
  return parts.hour * MINUTES_PER_HOUR + parts.minute;
}

/** Stable YYYY-MM-DD key for an instant in the schedule's IANA zone. */
export function schedulerDayKey(instant: Date, timeZone: string): string {
  const p = zonedParts(instant, timeZone);
  return `${String(p.year).padStart(4,"0")}-${String(p.month).padStart(2,"0")}-${String(p.day).padStart(2,"0")}`;
}

function civilDateFromKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12));
}

function civilKeyFromDate(date: Date): string {
  return `${String(date.getUTCFullYear()).padStart(4,"0")}-${String(date.getUTCMonth()+1).padStart(2,"0")}-${String(date.getUTCDate()).padStart(2,"0")}`;
}

/** Sunday-first civil week start, independent of the host machine's timezone. */
export function schedulerWeekStart(dayStart: Date, timeZone: string): Date {
  const parts = zonedParts(dayStart, timeZone);
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12));
  date.setUTCDate(date.getUTCDate() - parts.weekday);
  return date;
}

export function schedulerAddCivilDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

/** Resolve a wall-clock minute to an instant. Ambiguous fall-back times preserve
 * the reference instant's offset when possible; nonexistent spring-forward
 * times move to the first representable local time after the requested time.
 */
export function resolveZonedInstant(
  dateKey:string, minute:number, timeZone:string, reference?:Date,
):Date {
  if(!Number.isFinite(minute))throw new RangeError("Invalid wall-clock minute");
  const [year,month,day]=dateKey.split("-").map(Number);
  if(!year||!month||!day)throw new RangeError("Invalid civil date key");
  const targetMs=Date.UTC(year,month-1,day,0,minute);
  const target=new Date(targetMs);
  const targetParts={year:target.getUTCFullYear(),month:target.getUTCMonth()+1,day:target.getUTCDate(),hour:target.getUTCHours(),minute:target.getUTCMinutes()};
  const pseudoUtc=(parts:ReturnType<typeof zonedParts>)=>Date.UTC(parts.year,parts.month-1,parts.day,parts.hour,parts.minute);
  const offsetAt=(instant:Date)=>{
    const rounded=Math.floor(instant.getTime()/MS_PER_MINUTE)*MS_PER_MINUTE;
    return (pseudoUtc(zonedParts(new Date(rounded),timeZone))-rounded)/MS_PER_MINUTE;
  };
  const offsets=new Set([-36,-12,0,12,36].map(hours=>offsetAt(new Date(targetMs+hours*60*60_000))));
  const candidates=[...offsets].map(offset=>new Date(targetMs-offset*MS_PER_MINUTE));
  const exact=candidates.filter(candidate=>{
    const p=zonedParts(candidate,timeZone);
    return p.year===targetParts.year&&p.month===targetParts.month&&p.day===targetParts.day&&p.hour===targetParts.hour&&p.minute===targetParts.minute;
  }).sort((a,b)=>a.getTime()-b.getTime());
  if(exact.length){
    if(reference&&Number.isFinite(reference.getTime())){
      const referenceOffset=offsetAt(reference);
      const preserved=exact.find(candidate=>offsetAt(candidate)===referenceOffset);
      if(preserved)return preserved;
    }
    return exact[0];
  }
  const shifted=candidates.map(candidate=>{
    const parts=zonedParts(candidate,timeZone);
    return {candidate,diff:pseudoUtc(parts)-targetMs};
  });
  const forward=shifted.filter(item=>item.diff>0).sort((a,b)=>a.diff-b.diff||a.candidate.getTime()-b.candidate.getTime());
  if(forward.length)return forward[0].candidate;
  shifted.sort((a,b)=>b.diff-a.diff||a.candidate.getTime()-b.candidate.getTime());
  return shifted[0].candidate;
}

export function eventsOverlap(a: SchedulerEvent, b: SchedulerEvent): boolean {
  return a.start.getTime() < b.end.getTime() && b.start.getTime() < a.end.getTime();
}

/** Greedy interval-graph lane assignment, with cluster-wide width consistency. */
export function assignSchedulerLanes(events: readonly SchedulerEvent[]): SchedulerEventPlacement[] {
  if (!events.length) return [];
  const ordered = [...events].sort((a,b) => a.start.getTime()-b.start.getTime() || b.end.getTime()-a.end.getTime());
  const laneEnds: number[] = [];
  const lanes = new Map<string, number>();
  const seen = new Set<string>();
  for (const event of ordered) {
    if (!event.id || seen.has(event.id) || !Number.isFinite(event.start.getTime()) || !Number.isFinite(event.end.getTime()) || event.end <= event.start) {
      throw new RangeError("Scheduler events need unique stable IDs and positive finite durations");
    }
    seen.add(event.id);
    const lane = laneEnds.findIndex(end => end <= event.start.getTime());
    const target = lane < 0 ? laneEnds.length : lane;
    laneEnds[target] = event.end.getTime();
    lanes.set(event.id, target);
  }
  const clusterOf = new Map<string, number>();
  let clusterCount = 0;
  for (const event of ordered) {
    if (clusterOf.has(event.id)) continue;
    const cluster = clusterCount++;
    const queue = [event];
    clusterOf.set(event.id, cluster);
    while (queue.length) {
      const current = queue.pop()!;
      for (const other of ordered) {
        if (!clusterOf.has(other.id) && eventsOverlap(current, other)) {
          clusterOf.set(other.id, cluster);
          queue.push(other);
        }
      }
    }
  }
  const clusterLaneCount = Array.from({length:clusterCount},()=>0);
  for (const event of ordered) {
    const cluster = clusterOf.get(event.id)!;
    clusterLaneCount[cluster] = Math.max(clusterLaneCount[cluster], (lanes.get(event.id) ?? 0) + 1);
  }
  return ordered.map(event => ({
    event, lane: lanes.get(event.id) ?? 0,
    laneCount: clusterLaneCount[clusterOf.get(event.id)!] ?? 1,
  }));
}

export function columnsForSchedulerView(
  day: SchedulerDay, view: SchedulerView, focusedResourceId?: string,
): SchedulerColumn[] {
  if (view === "day") return day.resources.map(resource => ({id:resource.id,label:resource.label,resource}));
  const focused = day.resources.find(resource => resource.id === focusedResourceId) ?? day.resources[0];
  if (!focused) return [];
  const start = schedulerWeekStart(day.dayStart, day.timeZone);
  return Array.from({length:7},(_,index)=>{
    const date = schedulerAddCivilDays(start,index);
    const key = civilKeyFromDate(date);
    return {id:key,label:`${WEEKDAYS[index]} ${date.getUTCDate()}`,resource:undefined};
  }).map(column => ({...column,resource:focused}));
}

export function columnIdForSchedulerEvent(
  event: SchedulerEvent, view: SchedulerView, timeZone: string, focusedResourceId?: string,
): string | null {
  if (view === "day") return event.resourceId;
  if (focusedResourceId && event.resourceId !== focusedResourceId) return null;
  return schedulerDayKey(event.start,timeZone);
}

export function eventsForSchedulerView(
  day: SchedulerDay, events: readonly SchedulerEvent[], view: SchedulerView, focusedResourceId?: string,
): SchedulerEvent[] {
  if (view === "day") {
    const key = schedulerDayKey(day.dayStart,day.timeZone);
    return events.filter(event => schedulerDayKey(event.start,day.timeZone) === key);
  }
  const start = schedulerWeekStart(day.dayStart,day.timeZone);
  const keys = new Set(Array.from({length:7},(_,i)=>civilKeyFromDate(schedulerAddCivilDays(start,i))));
  return events.filter(event => keys.has(schedulerDayKey(event.start,day.timeZone)) &&
    (!focusedResourceId || event.resourceId === focusedResourceId));
}

export function eventRect(
  placement: SchedulerEventPlacement, day: Pick<SchedulerDay,"startHour"|"timeZone">, hourHeight: number,
): SchedulerEventRect {
  if (!Number.isFinite(hourHeight) || hourHeight <= 0) throw new RangeError("hourHeight must be positive");
  const {event,lane,laneCount}=placement;
  const top=((zonedMinutesOfDay(event.start,day.timeZone)-day.startHour*60)/60)*hourHeight;
  // Elapsed instant duration correctly spans DST transitions and midnight.
  const durationMinutes=(event.end.getTime()-event.start.getTime())/MS_PER_MINUTE;
  const laneWidth=1/laneCount;
  return {
    top, height:Math.max(durationMinutes/60*hourHeight,MIN_EVENT_HEIGHT),
    leftFraction:lane*laneWidth,
    widthFraction:laneWidth-(laneCount>1?LANE_GAP_FRACTION:0),
  };
}

export function schedulerGridHeight(day: Pick<SchedulerDay,"startHour"|"endHour">,hourHeight:number):number {
  if (!Number.isFinite(hourHeight)||hourHeight<=0||day.endHour<=day.startHour) throw new RangeError("Invalid scheduler grid bounds");
  return (day.endHour-day.startHour)*hourHeight;
}

export function schedulerHourRules(day: Pick<SchedulerDay,"startHour"|"endHour">):number[] {
  return Array.from({length:day.endHour-day.startHour+1},(_,i)=>day.startHour+i);
}

export function currentTimeOffset(now:Date,day:Pick<SchedulerDay,"startHour"|"endHour"|"timeZone">,hourHeight:number):number|null {
  const minute=zonedMinutesOfDay(now,day.timeZone);
  if(minute<day.startHour*60||minute>day.endHour*60)return null;
  return ((minute-day.startHour*60)/60)*hourHeight;
}

export function snapScheduleMinutes(minutes:number,increment=15):number {
  if(!Number.isFinite(minutes)||!Number.isInteger(increment)||increment<1||increment>MINUTES_PER_DAY) throw new RangeError("Invalid snap interval");
  return Math.round(minutes/increment)*increment;
}

/** Move by elapsed minutes while snapping/clamping against local wall-clock bounds. */
export function proposeScheduleMove(
  event:SchedulerEvent,deltaMinutes:number,day:Pick<SchedulerDay,"timeZone"|"startHour"|"endHour">,
  increment=15,resourceId=event.resourceId,
):SchedulerEvent {
  const duration=event.end.getTime()-event.start.getTime();
  if(!Number.isFinite(deltaMinutes)||duration<=0||!resourceId)throw new RangeError("Invalid scheduler move");
  const current=zonedMinutesOfDay(event.start,day.timeZone);
  const min=day.startHour*60,max=Math.max(min,day.endHour*60-duration/MS_PER_MINUTE);
  const target=deltaMinutes===0?current:Math.min(max,Math.max(min,snapScheduleMinutes(current,increment)+snapScheduleMinutes(deltaMinutes,increment)));
  const dateKey=schedulerDayKey(event.start,day.timeZone);
  const minInstant=resolveZonedInstant(dateKey,min,day.timeZone,event.start);
  const dayEnd=resolveZonedInstant(dateKey,day.endHour*60,day.timeZone,event.start);
  const maxInstant=new Date(Math.max(minInstant.getTime(),dayEnd.getTime()-duration));
  const proposed=deltaMinutes===0?event.start:resolveZonedInstant(dateKey,target,day.timeZone,event.start);
  const shifted=deltaMinutes===0?event.start:new Date(Math.min(maxInstant.getTime(),Math.max(minInstant.getTime(),proposed.getTime())));
  return {...event,resourceId,start:shifted,end:new Date(shifted.getTime()+duration)};
}

export function proposeScheduleResize(
  event:SchedulerEvent,edge:SchedulerResizeEdge,deltaMinutes:number,
  day:Pick<SchedulerDay,"timeZone"|"startHour"|"endHour">,increment=15,minimumDuration=15,
):SchedulerEvent {
  if(!Number.isFinite(deltaMinutes)||!Number.isInteger(minimumDuration)||minimumDuration<1||!Number.isFinite(event.start.getTime())||!Number.isFinite(event.end.getTime())||event.end<=event.start)throw new RangeError("Invalid resize request");
  const current=edge==="start"?event.start:event.end;
  const wall=snapScheduleMinutes(zonedMinutesOfDay(current,day.timeZone)+deltaMinutes,increment);
  const proposed=resolveZonedInstant(schedulerDayKey(current,day.timeZone),wall,day.timeZone,current);
  const eventDay=schedulerDayKey(event.start,day.timeZone);
  const dayStart=resolveZonedInstant(eventDay,day.startHour*60,day.timeZone,event.start);
  const dayEnd=resolveZonedInstant(eventDay,day.endHour*60,day.timeZone,event.start);
  if(edge==="start"){
    const lower=dayStart.getTime();
    const upper=event.end.getTime()-minimumDuration*MS_PER_MINUTE;
    const next=new Date(Math.min(upper,Math.max(lower,proposed.getTime())));
    return {...event,start:next};
  }
  const lower=event.start.getTime()+minimumDuration*MS_PER_MINUTE;
  const upper=dayEnd.getTime();
  const next=new Date(Math.max(lower,Math.min(upper,proposed.getTime())));
  return {...event,end:next};
}

/** Container-first column sizing. Narrow panes scroll instead of squeezing resources. */
export function resolveSchedulerColumns(
  availableWidth:number,columnCount:number,minimumColumnWidth=184,timeGutterWidth=64,
):SchedulerColumnGeometry {
  if(!Number.isFinite(availableWidth)||availableWidth<0||!Number.isInteger(columnCount)||columnCount<1||
    !Number.isFinite(minimumColumnWidth)||minimumColumnWidth<1||!Number.isFinite(timeGutterWidth)||timeGutterWidth<0) {
    throw new RangeError("Invalid scheduler column geometry");
  }
  const usable=availableWidth-timeGutterWidth;
  const columnWidth=Math.max(minimumColumnWidth,usable>0?usable/columnCount:minimumColumnWidth);
  const contentWidth=timeGutterWidth+columnCount*columnWidth;
  return {columnWidth,contentWidth,visibleColumns:Math.max(0,Math.floor(Math.max(0,usable)/columnWidth)),overflows:contentWidth>availableWidth};
}
