import { useRef, type ComponentRef, type ComponentType, type ReactNode } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import type { TronTheme } from "@nyc-tron/core/theme";
import { joinClasses } from "../styles.ts";
import { useLocalStore } from "../useLocalStore.ts";
import { accessibilityStateForRole } from "../web-aria-state.ts";
import { useTronTheme } from "../theme/theme-context.ts";
import type {SchedulerEventDragProps} from "./SchedulerEventDrag.types.ts";
import {
  assignSchedulerLanes, columnsForSchedulerView, columnIdForSchedulerEvent,
  currentTimeOffset, eventRect, eventsForSchedulerView, proposeScheduleMove,
  proposeScheduleResize, resolveSchedulerColumns, schedulerDayKey, schedulerGridHeight,
  schedulerHourRules, zonedMinutesOfDay, type SchedulerDay, type SchedulerEvent,
  type SchedulerColumn, type SchedulerResizeEdge, type SchedulerResource, type SchedulerView,
} from "./scheduler-model.ts";

export type {
  SchedulerBounds, SchedulerColumn, SchedulerColumnGeometry, SchedulerDay,
  SchedulerEvent, SchedulerEventPlacement, SchedulerEventRect, SchedulerResizeEdge,
  SchedulerResource, SchedulerView,
} from "./scheduler-model.ts";
export { SCHEDULER_LOCAL_TIME_ZONE } from "./scheduler-model.ts";

export interface SchedulerSlotSelection {
  /** Resource ID in day view, or the focused resource ID in week view. */
  resourceId: string;
  /** Civil date key in the schedule's IANA zone. */
  dateKey: string;
  /** Wall-clock minutes in the selected date and schedule time zone. */
  startMinute: number;
  endMinute: number;
  timeZone: string;
}

export interface SchedulerAvailability {
  resourceId: string;
  dateKey: string;
  startMinute: number;
  endMinute: number;
  status: "available" | "blocked" | "unavailable" | "busy";
  label?: string;
}

export interface SchedulerLabels {
  day?: string;
  week?: string;
  now?: string;
  /** Accessible name of the scrollable hour grid on web. Defaults to "Schedule". */
  grid?: string;
  moveEvent?: (title: string) => string;
  resizeStart?: (title: string) => string;
  resizeEnd?: (title: string) => string;
  emptySlot?: (resource: string, hour: string) => string;
  /** Status line beside the view switch in week view. Defaults to "Week view". */
  weekView?: string;
  /** Shown when no resource column is left to draw. Defaults to "No resources to display". */
  noResources?: string;
}

export interface SchedulerProps {
  day: SchedulerDay;
  now: Date;
  view?: SchedulerView;
  focusedResourceId?: string;
  resourceFilter?: readonly string[];
  hourHeight?: number;
  slotMinutes?: number;
  minimumColumnWidth?: number;
  timeGutterWidth?: number;
  selectedEventId?: string | null;
  editable?: boolean;
  allowResourceMove?: boolean;
  allowResize?: boolean;
  showCurrentTime?: boolean;
  /**
   * Draw the Day/Week switch and its status line. Set false when the host
   * has its own view tabs; then no toolbar row is drawn at all.
   * @default true
   */
  showViewSwitcher?: boolean;
  /**
   * Minutes since midnight to scroll the hour grid to when it first lays out.
   * Left undefined, the grid opens one hour above the current time when
   * `showCurrentTime` is on and the schedule shows today, else at the top.
   */
  initialScrollMinute?: number;
  /**
   * Text for a column header, such as "Mon" instead of "Mon 15" on a narrow
   * screen. The column's full label stays its accessible name.
   * @default column.label
   */
  formatColumnLabel?: (column: SchedulerColumn) => string;
  availability?: readonly SchedulerAvailability[];
  labels?: SchedulerLabels;
  onViewChange?: (view: SchedulerView) => void;
  onEventSelect?: (event: SchedulerEvent) => void;
  /** Host owns persistence, permission checks and conflict policy. */
  onEventMove?: (event: SchedulerEvent, proposal: SchedulerEvent) => void;
  onEventResize?: (event: SchedulerEvent, proposal: SchedulerEvent, edge: SchedulerResizeEdge) => void;
  /** The host resolves the wall-clock slot into its own booking/instant model. */
  onEmptySlotPress?: (slot: SchedulerSlotSelection) => void;
  /**
   * Label for an hour rule in the time gutter and in the empty-slot button's
   * accessible name. Receives 0-24.
   * @default 12-hour labels such as "9AM" and "3PM"
   */
  formatHour?: (hour: number) => string;
  /**
   * Every time the Scheduler draws for an event: the block's time range and
   * its accessible name. Receives minutes since midnight in the schedule's
   * zone (`zonedMinutesOfDay`, which also works on Hermes without Intl).
   * @default 12-hour times such as "9:30 AM"
   */
  formatTime?: (minuteOfDay: number) => string;
  renderEvent?: (event: SchedulerEvent, selected: boolean) => ReactNode;
  renderResourceHeader?: (resource: SchedulerResource) => ReactNode;
  className?: string;
  testID?: string;
}

interface SchedulerLocalState { width: number }
const DEFAULT_HOUR_HEIGHT = 64;
const DEFAULT_COLUMN_WIDTH = 184;
const DEFAULT_GUTTER_WIDTH = 64;

/** The default `formatHour`: "12AM", "9AM", "3PM". */
export function formatSchedulerHour(hour:number):string {
  const suffix=hour<12||hour===24?"AM":"PM";
  const normalized=hour%12===0?12:hour%12;
  return `${normalized}${suffix}`;
}
/** The default `formatTime`: "9:30 AM" for 570, "12:00 PM" for 720. */
export function formatSchedulerTime(minuteOfDay:number):string {
  const hour=Math.floor(minuteOfDay/60)%24;
  const normalized=hour%12===0?12:hour%12;
  return `${normalized}:${String(Math.round(minuteOfDay)%60).padStart(2,"0")} ${hour<12?"AM":"PM"}`;
}

/**
 * Inline colours, radii and border widths from the nearest TronThemeProvider.
 * Hosts without Uniwind (QNX, Marathon) ignore className, so these are what
 * paint the schedule there. Without a provider every entry is empty and the
 * className tokens, which read the app's theme CSS variables, apply.
 */
function schedulerThemeStyles(theme:TronTheme|undefined){
  if(!theme)return {
    line:StyleSheet.hairlineWidth, label:{}, rule:{}, now:{}, frame:{}, toolbar:{}, empty:{}, segment:{}, segmentOn:{}, header:{}, headerRow:{},
    event:{}, eventOn:{}, title:{}, muted:{}, conflict:{}, tone:()=>({}),
  };
  const c=theme.colors, line=theme.shape.borderWidth;
  // The theme has no spacing scale; density is its spacing token.
  const unit={compact:2,comfortable:4,touch:6}[theme.density];
  const tones={available:c.success??c.primary,blocked:c.accent??c.primary,busy:c.surfaceSunken,unavailable:c.danger??c.textMuted};
  return {
    line,
    label:{color:c.textMuted},
    rule:{backgroundColor:c.border},
    now:{backgroundColor:c.accent??c.primary},
    frame:{backgroundColor:c.surfaceRaised,borderColor:c.border,borderWidth:line,borderRadius:theme.shape.cardRadius},
    toolbar:{backgroundColor:c.surfaceRaised,borderColor:c.border,borderWidth:line,borderRadius:theme.shape.controlRadius,padding:unit},
    empty:{borderColor:c.border,borderWidth:line,borderRadius:theme.shape.cardRadius},
    segment:{borderRadius:theme.shape.controlRadius,paddingHorizontal:unit*3,paddingVertical:unit*2},
    headerRow:{backgroundColor:c.surfaceRaised,borderColor:c.border,borderBottomWidth:line},
    header:{paddingHorizontal:unit*3,paddingVertical:unit*3,borderColor:c.border,borderStartWidth:line},
    segmentOn:{backgroundColor:c.surfaceSunken},
    event:{backgroundColor:c.surfaceRaised,borderColor:c.border,borderWidth:line,borderRadius:theme.shape.controlRadius},
    eventOn:{backgroundColor:c.surfaceSunken,borderColor:c.primary},
    title:{color:c.text},
    muted:{color:c.textMuted},
    conflict:{color:c.danger??c.text},
    // Availability is a tint: the tone at a tenth of its strength.
    tone:(status:SchedulerAvailability["status"])=>({backgroundColor:tones[status],opacity:status==="busy"?1:0.1}),
  };
}

function keyFromEvent(event:{key?:string;nativeEvent?:{key?:string}}):string|undefined {
  return event.key??event.nativeEvent?.key;
}
function clamp(value:number,min:number,max:number):number {
  return Math.max(min,Math.min(max,value));
}

/**
 * First-class resource/day/week scheduler.
 *
 * Geometry and event dates are derived from absolute Date instants and an
 * explicit IANA time zone. The host owns state, booking, authorization,
 * conflict policy and persistence. Native dragging animates on the UI thread
 * and commits once on release; web supports pointer and keyboard input.
 *
 * Responsive sizing is container-first: columns stretch to fill a wide pane,
 * but never shrink below minimumColumnWidth. Narrow panes scroll horizontally
 * instead of crushing resource columns or losing scheduling controls.
 *
 * Colours, radii and border widths come from the theme: inside a
 * `TronThemeProvider` they are set inline from its theme, which is what QNX
 * and Marathon draw, and elsewhere the className tokens read the app's theme
 * CSS variables. `formatHour` and `formatTime` replace the 12-hour labels,
 * for example with a 24-hour clock.
 */
export function SchedulerBody({
  Drag,
  day, now, view="day", focusedResourceId, resourceFilter=[],
  hourHeight=DEFAULT_HOUR_HEIGHT, slotMinutes=15,
  minimumColumnWidth=DEFAULT_COLUMN_WIDTH, timeGutterWidth=DEFAULT_GUTTER_WIDTH,
  selectedEventId=null, editable=false, allowResourceMove=false, allowResize=true,
  showCurrentTime=true, showViewSwitcher=true, initialScrollMinute, formatColumnLabel,
  availability=[], labels, onViewChange, onEventSelect,
  onEventMove, onEventResize, onEmptySlotPress, formatHour=formatSchedulerHour,
  formatTime:formatMinute=formatSchedulerTime, renderEvent, renderResourceHeader,
  className, testID,
}:SchedulerProps&{Drag:ComponentType<SchedulerEventDragProps>}) {
  if(!Number.isFinite(hourHeight)||hourHeight<32||hourHeight>240||
    !Number.isInteger(slotMinutes)||slotMinutes<1||slotMinutes>1440||
    !Number.isInteger(day.startHour)||!Number.isInteger(day.endHour)||
    day.startHour<0||day.endHour>24||day.endHour<=day.startHour||
    !Number.isFinite(day.dayStart.getTime())) {
    throw new RangeError("Invalid scheduler day, hour scale or snap interval");
  }

  const [measurement,store]=useLocalStore<SchedulerLocalState>(()=>({width:0}));
  const onLayout=(event:LayoutChangeEvent)=>{
    const width=event.nativeEvent.layout.width;
    if(width!==store.get().width)store.set({width});
  };

  const focused=focusedResourceId??day.resources[0]?.id;
  const resources=view==="day"
    ? day.resources.filter(resource=>resourceFilter.length===0||resourceFilter.includes(resource.id))
    : day.resources.filter(resource=>resource.id===focused);
  const columns=columnsForSchedulerView({...day,resources},view,focused);
  const visibleEvents=eventsForSchedulerView(day,day.events,view,focused);
  const geometry=resolveSchedulerColumns(measurement.width,columns.length||1,minimumColumnWidth,timeGutterWidth);
  const gridHeight=schedulerGridHeight(day,hourHeight);
  const hours=schedulerHourRules(day);
  const currentOffset=showCurrentTime&&view==="day"?currentTimeOffset(now,day,hourHeight):null;
  const todayKey=schedulerDayKey(now,day.timeZone);
  const dayKey=schedulerDayKey(day.dayStart,day.timeZone);
  const snapPx=(slotMinutes/60)*hourHeight;
  const web=Platform.OS==="web";
  const themed=schedulerThemeStyles(useTronTheme()?.theme);
  const timeOf=(instant:Date)=>formatMinute(zonedMinutesOfDay(instant,day.timeZone));
  // The name repeats the block's visible text in order, so speech and the
  // screen agree (WCAG 2.5.3); the time range is named even when it is clipped.
  // Each line below ends in a space: on web the lines are sibling divs, and
  // without it axe reads "Design review2:00 PM" as the visible text.
  const eventName=(event:SchedulerEvent)=>[
    event.title,`${timeOf(event.start)} – ${timeOf(event.end)}`,
    event.kind,event.status,event.recurrenceLabel,event.conflict?"Conflict":undefined,
  ].filter(Boolean).join(", ");
  // Resize handles are half an hour tall, centred on the event's edge.
  const handleHeight=hourHeight/2;
  const showsToday=view==="day"?dayKey===todayKey:columns.some(column=>column.id===todayKey);
  const scrollMinute=initialScrollMinute??(showCurrentTime&&showsToday?zonedMinutesOfDay(now,day.timeZone)-60:undefined);
  const scrollY=scrollMinute===undefined?0:clamp((scrollMinute/60-day.startHour)*hourHeight,0,gridHeight);
  const grid=useRef<ComponentRef<typeof ScrollView>>(null);
  const scrolled=useRef(false);
  // Scroll once, after the first content layout, so every host can honour it.
  const onGridContentSize=()=>{
    if(scrolled.current)return;
    scrolled.current=true;
    if(scrollY>0)grid.current?.scrollTo({y:scrollY,animated:false});
  };

  const byColumn=new Map(columns.map(column=>[
    column.id,
    assignSchedulerLanes(visibleEvents.filter(event=>
      columnIdForSchedulerEvent(event,view,day.timeZone,focused)===column.id
    )),
  ]));

  const moveEvent=(event:SchedulerEvent,deltaX:number,deltaY:number)=>{
    if(!editable||event.disabled||event.movable===false||!onEventMove)return;
    const deltaMinutes=(deltaY/hourHeight)*60;
    let resourceId=event.resourceId;
    if(view==="day"&&allowResourceMove&&resources.length>0){
      const sourceIndex=resources.findIndex(resource=>resource.id===event.resourceId);
      const targetIndex=clamp(sourceIndex+Math.round(deltaX/geometry.columnWidth),0,resources.length-1);
      const target=resources[targetIndex];
      if(target&&!target.disabled)resourceId=target.id;
    }
    const proposal=proposeScheduleMove(event,deltaMinutes,day,slotMinutes,resourceId);
    onEventMove(event,proposal);
  };

  const resizeEvent=(event:SchedulerEvent,edge:SchedulerResizeEdge,deltaY:number)=>{
    if(!editable||event.disabled||event.resizable===false||!allowResize||!onEventResize)return;
    const deltaMinutes=(deltaY/hourHeight)*60;
    const proposal=proposeScheduleResize(event,edge,deltaMinutes,day,slotMinutes,slotMinutes);
    onEventResize(event,proposal,edge);
  };

  const nudgeEvent=(event:SchedulerEvent,deltaMinutes:number)=>{
    if(!editable||event.disabled||event.movable===false||!onEventMove)return;
    onEventMove(event,proposeScheduleMove(event,deltaMinutes,day,slotMinutes,event.resourceId));
  };
  const nudgeResource=(event:SchedulerEvent,delta:number)=>{
    if(!editable||event.disabled||event.movable===false||!allowResourceMove||view!=="day"||!onEventMove)return;
    const source=resources.findIndex(resource=>resource.id===event.resourceId);
    const target=resources[clamp(source+delta,0,resources.length-1)];
    if(target&&!target.disabled)onEventMove(event,proposeScheduleMove(event,0,day,slotMinutes,target.id));
  };
  const nudgeResize=(event:SchedulerEvent,edge:SchedulerResizeEdge,deltaMinutes:number)=>{
    if(!editable||event.disabled||event.resizable===false||!allowResize||!onEventResize)return;
    onEventResize(event,proposeScheduleResize(event,edge,deltaMinutes,day,slotMinutes,slotMinutes),edge);
  };

  return <View onLayout={onLayout} testID={testID} {...{className:joinClasses("w-full min-w-0 flex-1 overflow-hidden gap-3",className)}}>
    {showViewSwitcher?<View {...{className:"flex-row flex-wrap items-center justify-between gap-3"}}>
      <View style={themed.toolbar} {...{className:"flex-row items-center gap-1 rounded-control border border-border bg-surface-raised p-1"}}>
        {(["day","week"] as const).map(value=><Pressable key={value}
          accessibilityRole="button" accessibilityState={accessibilityStateForRole("button",{selected:view===value})}
          {...(web?{"aria-pressed":view===value}:{})}
          disabled={!onViewChange||view===value} onPress={()=>onViewChange?.(value)}
          style={[themed.segment,view===value&&themed.segmentOn]}
          {...{className:joinClasses("rounded-control px-3 py-2",view===value&&"bg-surface-sunken")}}>
          <Text style={themed.title} {...{className:"text-sm font-medium text-text"}}>{value==="day"?(labels?.day??"Day"):(labels?.week??"Week")}</Text>
        </Pressable>)}
      </View>
      <Text accessibilityLiveRegion="polite" role="status" style={themed.muted} {...{className:"text-xs text-text-muted"}}>
        {view==="day"?dayKey:(labels?.weekView??"Week view")}
      </Text>
    </View>:null}

    {columns.length===0?<View role="status" style={themed.empty} {...{className:"flex-1 items-center justify-center rounded-card border border-border p-6"}}>
      <Text style={themed.title} {...{className:"font-medium text-text"}}>{labels?.noResources??"No resources to display"}</Text>
    </View>:<View style={themed.frame} {...{className:"min-h-0 flex-1 overflow-hidden rounded-card border border-border bg-surface-raised"}}>
      <ScrollView horizontal style={{flex:1}} contentContainerStyle={{flexGrow:1}} showsHorizontalScrollIndicator>
        <View style={{width:geometry.contentWidth,flex:1}}>
          {/* The header row sits outside the vertical scroller: it scrolls
              sideways with the columns and stays put when the grid scrolls,
              including the initial scroll, with no sticky-header support
              (react-native-qnx moves sticky headers only from onScroll). */}
          <View style={[{width:geometry.contentWidth},themed.headerRow]} {...{className:"flex-row border-b border-border bg-surface-raised"}}>
            <View style={{width:timeGutterWidth}}/>
            {columns.map(column=><View key={column.id} style={[{width:geometry.columnWidth},themed.header]} {...{className:"flex-row items-center border-s border-border px-3 py-3"}}>
              {view==="day"&&column.resource&&renderResourceHeader?renderResourceHeader(column.resource):<Text numberOfLines={1} accessibilityLabel={column.label} style={themed.title} {...{className:"flex-1 text-sm font-semibold text-text"}}>{formatColumnLabel?formatColumnLabel(column):column.label}</Text>}
            </View>)}
          </View>
          {/* On web the hour grid is itself a tab stop, so keyboard users can
              scroll it when no event or slot inside is pressable. */}
          <ScrollView ref={grid} onContentSizeChange={onGridContentSize} style={{flex:1}} showsVerticalScrollIndicator
            {...(web?{tabIndex:0,"aria-label":labels?.grid??"Schedule"}:{})}>
            <View style={{width:geometry.contentWidth,height:gridHeight+hourHeight/2,flexDirection:"row"}}>
              <View style={{width:timeGutterWidth}}>
                {/* Each label is centred on its rule; the first sits below the top edge. */}
                {hours.map((hour,index)=><View key={hour} pointerEvents="none"
                  style={{position:"absolute",top:index===0?0:index*hourHeight-hourHeight/2,height:index===0?hourHeight/2:hourHeight,left:0,right:0,justifyContent:index===0?"flex-start":"center"}}
                  {...{className:"items-end pe-2"}}>
                  <Text style={themed.label} {...{className:"text-xs text-text-muted"}}>{formatHour(hour)}</Text>
                </View>)}
              </View>

              {columns.map(column=>{
                const placed=byColumn.get(column.id)??[];
                const columnResourceId=view==="day"?column.id:(focused??"");
                const columnDateKey=view==="day"?dayKey:column.id;
                const columnEvents=placed;
                const columnNowOffset=!showCurrentTime?null:(view==="week"&&column.id===todayKey?currentTimeOffset(now,day,hourHeight):currentOffset);
                return <View key={column.id} style={{width:geometry.columnWidth,height:gridHeight,position:"relative"}} {...{className:"border-s border-border"}}>
                  {hours.map((hour,index)=><View key={hour} style={[{position:"absolute",top:index*hourHeight,left:0,right:0,height:themed.line},themed.rule]} {...{className:"bg-border"}}/>)}
                  {onEmptySlotPress?hours.slice(0,-1).map(hour=><Pressable key={hour}
                    accessibilityRole="button"
                    accessibilityLabel={labels?.emptySlot?.(column.label,formatHour(hour))??`Create event for ${column.label} at ${formatHour(hour)}`}
                    onPress={()=>onEmptySlotPress({resourceId:columnResourceId,dateKey:columnDateKey,startMinute:hour*60,endMinute:Math.min(hour*60+slotMinutes,day.endHour*60),timeZone:day.timeZone})}
                    style={{position:"absolute",top:(hour-day.startHour)*hourHeight,height:hourHeight,left:0,right:0,zIndex:0}}
                    {...{className:"bg-transparent"}}/>):null}

                  {availability.filter(item=>item.resourceId===columnResourceId&&item.dateKey===columnDateKey).map((item,index)=>{
                    const startMinute=clamp(item.startMinute,day.startHour*60,day.endHour*60);
                    const endMinute=clamp(item.endMinute,day.startHour*60,day.endHour*60);
                    if(endMinute<=startMinute)return null;
                    const top=((startMinute-day.startHour*60)/60)*hourHeight;
                    const height=((endMinute-startMinute)/60)*hourHeight;
                    return <View key={`${item.resourceId}-${item.dateKey}-${index}`} pointerEvents="none"
                      style={[{position:"absolute",top,height,left:0,right:0,zIndex:1},themed.tone(item.status)]}
                      {...{className:item.status==="available"?"bg-success/10":item.status==="blocked"?"bg-accent/10":item.status==="busy"?"bg-surface-sunken":"bg-danger/10"}}/>;
                  })}

                  {columnEvents.map(placement=>{
                    const event=placement.event;
                    const rect=eventRect(placement,day,hourHeight);
                    const top=clamp(rect.top,0,gridHeight);
                    const bottom=clamp(rect.top+rect.height,0,gridHeight);
                    const height=Math.max(0,bottom-top);
                    if(height<=0)return null;
                    const left=rect.leftFraction*geometry.columnWidth;
                    const width=rect.widthFraction*geometry.columnWidth;
                    const selected=event.id===selectedEventId;
                    const canMove=editable&&!event.disabled&&event.movable!==false&&!!onEventMove;
                    const canResize=editable&&!event.disabled&&event.resizable!==false&&allowResize&&!!onEventResize;
                    return <View key={event.id} pointerEvents="box-none">
                      <Drag top={top} height={height} left={left} width={width}
                        snapX={view==="day"&&allowResourceMove?geometry.columnWidth:0} snapY={snapPx} enabled={canMove} horizontalEnabled={view==="day"&&allowResourceMove}
                        onCommit={(dx,dy)=>moveEvent(event,dx,dy)}>
                        <Pressable accessibilityRole="button"
                          accessibilityLabel={eventName(event)}
                          accessibilityState={accessibilityStateForRole("button",{selected,disabled:!onEventSelect})}
                          {...(web?{"aria-pressed":selected}:{})}
                          accessibilityActions={[{name:"increment",label:"Move later"},{name:"decrement",label:"Move earlier"},{name:"expand",label:"Extend event"},{name:"collapse",label:"Shorten event"}]}
                          onAccessibilityAction={action=>{if(action.nativeEvent.actionName==="increment")nudgeEvent(event,slotMinutes);if(action.nativeEvent.actionName==="decrement")nudgeEvent(event,-slotMinutes);if(action.nativeEvent.actionName==="expand")nudgeResize(event,"end",slotMinutes);if(action.nativeEvent.actionName==="collapse")nudgeResize(event,"end",-slotMinutes);}}
                          onKeyDown={keyEvent=>{
                            const key=keyFromEvent(keyEvent as unknown as {key?:string;nativeEvent?:{key?:string}});
                            if(key==="ArrowUp")nudgeEvent(event,-slotMinutes);
                            if(key==="ArrowDown")nudgeEvent(event,slotMinutes);
                            if(key==="ArrowLeft"&&view==="day"&&allowResourceMove)nudgeResource(event,-1);
                            if(key==="ArrowRight"&&view==="day"&&allowResourceMove)nudgeResource(event,1);
                          }}
                          disabled={!onEventSelect}
                          onPress={()=>onEventSelect?.(event)}
                          style={[{flex:1,minWidth:0},themed.event,selected&&themed.eventOn]}
                          {...{className:joinClasses("overflow-hidden rounded-control border border-border bg-surface-raised p-2",selected&&"border-primary bg-surface-sunken")}}>
                          {renderEvent?renderEvent(event,selected):<>
                            <Text numberOfLines={2} style={themed.title} {...{className:"text-xs font-semibold text-text"}}>{event.title}{" "}</Text>
                            {height>hourHeight*0.625?<Text numberOfLines={1} style={themed.muted} {...{className:"text-xs text-text-muted"}}>{timeOf(event.start)} – {timeOf(event.end)}{" "}</Text>:null}
                            {event.kind?<Text numberOfLines={1} style={themed.muted} {...{className:"text-xs text-text-muted"}}>{event.kind}{" "}</Text>:null}
                            {event.status?<Text numberOfLines={1} style={themed.muted} {...{className:"text-xs text-text-muted"}}>{event.status}{" "}</Text>:null}
                            {event.recurrenceLabel?<Text numberOfLines={1} style={themed.muted} {...{className:"text-xs text-text-muted"}}>{event.recurrenceLabel}{" "}</Text>:null}
                            {event.conflict?<Text numberOfLines={1} style={themed.conflict} {...{className:"text-xs text-danger"}}>Conflict{" "}</Text>:null}
                          </>}
                        </Pressable>
                      </Drag>

                      {canResize?<>
                        <Drag top={Math.max(0,top-handleHeight/2)} height={handleHeight} left={left} width={width}
                          snapX={0} snapY={snapPx} enabled={canResize} horizontalEnabled={false}
                          onCommit={(_dx,dy)=>resizeEvent(event,"start",dy)}>
                          <Pressable accessibilityRole="button" accessibilityLabel={labels?.resizeStart?.(event.title)??`Resize start of ${event.title}`}
                            accessibilityActions={[{name:"increment",label:"Move start later"},{name:"decrement",label:"Move start earlier"}]}
                            onAccessibilityAction={action=>nudgeResize(event,"start",action.nativeEvent.actionName==="increment"?slotMinutes:-slotMinutes)}
                            onKeyDown={keyEvent=>{const key=keyFromEvent(keyEvent as unknown as {key?:string;nativeEvent?:{key?:string}});if(key==="ArrowUp")nudgeResize(event,"start",-slotMinutes);if(key==="ArrowDown")nudgeResize(event,"start",slotMinutes);}}
                            onPress={()=>nudgeResize(event,"start",-slotMinutes)}
                            {...{className:"h-full w-full items-center justify-center bg-transparent"}}>
                            <Text style={themed.muted} {...{className:"text-xs text-text-muted"}}>━━━━</Text>
                          </Pressable>
                        </Drag>
                        <Drag top={Math.max(0,top+height-handleHeight/2)} height={handleHeight} left={left} width={width}
                          snapX={0} snapY={snapPx} enabled={canResize}
                          onCommit={(_dx,dy)=>resizeEvent(event,"end",dy)}>
                          <Pressable accessibilityRole="button" accessibilityLabel={labels?.resizeEnd?.(event.title)??`Resize end of ${event.title}`}
                            accessibilityActions={[{name:"increment",label:"Move end later"},{name:"decrement",label:"Move end earlier"}]}
                            onAccessibilityAction={action=>nudgeResize(event,"end",action.nativeEvent.actionName==="increment"?slotMinutes:-slotMinutes)}
                            onKeyDown={keyEvent=>{const key=keyFromEvent(keyEvent as unknown as {key?:string;nativeEvent?:{key?:string}});if(key==="ArrowUp")nudgeResize(event,"end",-slotMinutes);if(key==="ArrowDown")nudgeResize(event,"end",slotMinutes);}}
                            onPress={()=>nudgeResize(event,"end",slotMinutes)}
                            {...{className:"h-full w-full items-center justify-center bg-transparent"}}>
                            <Text style={themed.muted} {...{className:"text-xs text-text-muted"}}>━━━━</Text>
                          </Pressable>
                        </Drag>
                      </>:null}
                    </View>;
                  })}

                  {columnNowOffset===null?null:<View pointerEvents="none" style={[{position:"absolute",top:columnNowOffset,left:0,right:0,height:themed.line*2,zIndex:20},themed.now]} {...{className:"bg-accent"}}/>}
                </View>;
              })}
            </View>
          </ScrollView>
        </View>
      </ScrollView>
    </View>}
  </View>;
}
