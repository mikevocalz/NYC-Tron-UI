import { type ComponentType, type ReactNode } from "react";
import { Platform, Pressable, ScrollView, Text, View, type LayoutChangeEvent } from "react-native";
import { joinClasses } from "../styles.ts";
import { useLocalStore } from "../useLocalStore.ts";
import { accessibilityStateForRole } from "../web-aria-state.ts";
import type {SchedulerEventDragProps} from "./SchedulerEventDrag.types.ts";
import {
  assignSchedulerLanes, columnsForSchedulerView, columnIdForSchedulerEvent,
  currentTimeOffset, eventRect, eventsForSchedulerView, hasIntlDateTimeFormat, proposeScheduleMove,
  proposeScheduleResize, resolveSchedulerColumns, schedulerDayKey, schedulerGridHeight,
  schedulerHourRules, SCHEDULER_LOCAL_TIME_ZONE, zonedMinutesOfDay, type SchedulerDay, type SchedulerEvent,
  type SchedulerResizeEdge, type SchedulerResource, type SchedulerView,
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
  availability?: readonly SchedulerAvailability[];
  labels?: SchedulerLabels;
  onViewChange?: (view: SchedulerView) => void;
  onEventSelect?: (event: SchedulerEvent) => void;
  /** Host owns persistence, permission checks and conflict policy. */
  onEventMove?: (event: SchedulerEvent, proposal: SchedulerEvent) => void;
  onEventResize?: (event: SchedulerEvent, proposal: SchedulerEvent, edge: SchedulerResizeEdge) => void;
  /** The host resolves the wall-clock slot into its own booking/instant model. */
  onEmptySlotPress?: (slot: SchedulerSlotSelection) => void;
  renderEvent?: (event: SchedulerEvent, selected: boolean) => ReactNode;
  renderResourceHeader?: (resource: SchedulerResource) => ReactNode;
  className?: string;
  testID?: string;
}

interface SchedulerLocalState { width: number }
const TIME_LABEL_TAIL = 24;
const DEFAULT_HOUR_HEIGHT = 64;
const DEFAULT_COLUMN_WIDTH = 184;
const DEFAULT_GUTTER_WIDTH = 64;

function formatHourLabel(hour:number):string {
  const suffix=hour<12?"AM":"PM";
  const normalized=hour%12===0?12:hour%12;
  return `${normalized}${suffix}`;
}
/**
 * "9:30 AM" in the schedule zone. Without Intl (Hermes built without it on
 * react-native-qnx) the wall clock comes from zonedMinutesOfDay: UTC for
 * "UTC", the device zone otherwise.
 */
function formatTime(instant:Date,timeZone:string):string {
  if(hasIntlDateTimeFormat()){
    return new Intl.DateTimeFormat("en-US",{
      timeZone:timeZone===SCHEDULER_LOCAL_TIME_ZONE?undefined:timeZone,hour:"numeric",minute:"2-digit",
    }).format(instant);
  }
  const minutes=zonedMinutesOfDay(instant,timeZone);
  const hour=Math.floor(minutes/60);
  const normalized=hour%12===0?12:hour%12;
  return `${normalized}:${String(minutes%60).padStart(2,"0")} ${hour<12?"AM":"PM"}`;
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
 */
export function SchedulerBody({
  Drag,
  day, now, view="day", focusedResourceId, resourceFilter=[],
  hourHeight=DEFAULT_HOUR_HEIGHT, slotMinutes=15,
  minimumColumnWidth=DEFAULT_COLUMN_WIDTH, timeGutterWidth=DEFAULT_GUTTER_WIDTH,
  selectedEventId=null, editable=false, allowResourceMove=false, allowResize=true,
  showCurrentTime=true, availability=[], labels, onViewChange, onEventSelect,
  onEventMove, onEventResize, onEmptySlotPress, renderEvent, renderResourceHeader,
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
    <View {...{className:"flex-row flex-wrap items-center justify-between gap-3"}}>
      <View {...{className:"flex-row items-center gap-1 rounded-control border border-border bg-surface-raised p-1"}}>
        {(["day","week"] as const).map(value=><Pressable key={value}
          accessibilityRole="button" accessibilityState={accessibilityStateForRole("button",{selected:view===value})}
          {...(web?{"aria-pressed":view===value}:{})}
          disabled={!onViewChange||view===value} onPress={()=>onViewChange?.(value)}
          {...{className:joinClasses("rounded-control px-3 py-2",view===value&&"bg-surface-selected")}}>
          <Text {...{className:"text-sm font-medium text-text"}}>{value==="day"?(labels?.day??"Day"):(labels?.week??"Week")}</Text>
        </Pressable>)}
      </View>
      <Text accessibilityLiveRegion="polite" role="status" {...{className:"text-xs text-text-muted"}}>
        {view==="day"?dayKey:"Week view"}
      </Text>
    </View>

    {columns.length===0?<View role="status" {...{className:"flex-1 items-center justify-center rounded-card border border-border p-6"}}>
      <Text {...{className:"font-medium text-text"}}>No resources to display</Text>
    </View>:<View {...{className:"min-h-0 flex-1 overflow-hidden rounded-card border border-border bg-surface-raised"}}>
      <ScrollView horizontal style={{flex:1}} contentContainerStyle={{flexGrow:1}} showsHorizontalScrollIndicator>
        <View style={{width:geometry.contentWidth,flex:1}}>
          {/* On web the hour grid is itself a tab stop, so keyboard users can
              scroll it when no event or slot inside is pressable. */}
          <ScrollView style={{flex:1}} stickyHeaderIndices={[0]} showsVerticalScrollIndicator
            {...(web?{tabIndex:0,"aria-label":labels?.grid??"Schedule"}:{})}>
            <View style={{width:geometry.contentWidth}} {...{className:"flex-row border-b border-border bg-surface-raised"}}>
              <View style={{width:timeGutterWidth}}/>
              {columns.map(column=><View key={column.id} style={{width:geometry.columnWidth}} {...{className:"flex-row items-center border-s border-border px-3 py-3"}}>
                {view==="day"&&column.resource&&renderResourceHeader?renderResourceHeader(column.resource):<Text numberOfLines={1} {...{className:"flex-1 text-sm font-semibold text-text"}}>{column.label}</Text>}
              </View>)}
            </View>
            <View style={{width:geometry.contentWidth,height:gridHeight+TIME_LABEL_TAIL,flexDirection:"row"}}>
              <View style={{width:timeGutterWidth}}>
                {hours.map((hour,index)=><Text key={hour}
                  style={{position:"absolute",top:Math.max(0,index*hourHeight-6),right:8}}
                  {...{className:"text-xs text-text-muted"}}>{formatHourLabel(hour)}</Text>)}
              </View>

              {columns.map(column=>{
                const placed=byColumn.get(column.id)??[];
                const columnResourceId=view==="day"?column.id:(focused??"");
                const columnDateKey=view==="day"?dayKey:column.id;
                const columnEvents=placed;
                const columnNowOffset=!showCurrentTime?null:(view==="week"&&column.id===todayKey?currentTimeOffset(now,day,hourHeight):currentOffset);
                return <View key={column.id} style={{width:geometry.columnWidth,height:gridHeight,position:"relative"}} {...{className:"border-s border-border"}}>
                  {hours.map((hour,index)=><View key={hour} style={{position:"absolute",top:index*hourHeight,left:0,right:0,height:1}} {...{className:"bg-border/50"}}/>)}
                  {onEmptySlotPress?hours.slice(0,-1).map(hour=><Pressable key={hour}
                    accessibilityRole="button"
                    accessibilityLabel={labels?.emptySlot?.(column.label,formatHourLabel(hour))??`Create event for ${column.label} at ${formatHourLabel(hour)}`}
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
                      style={{position:"absolute",top,height,left:0,right:0,zIndex:1}}
                      {...{className:item.status==="available"?"bg-success/10":item.status==="blocked"?"bg-warning/10":item.status==="busy"?"bg-surface-sunken":"bg-danger/10"}}/>;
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
                    const handleHeight=32;
                    return <View key={event.id} pointerEvents="box-none">
                      <Drag top={top} height={height} left={left} width={width}
                        snapX={view==="day"&&allowResourceMove?geometry.columnWidth:0} snapY={snapPx} enabled={canMove} horizontalEnabled={view==="day"&&allowResourceMove}
                        onCommit={(dx,dy)=>moveEvent(event,dx,dy)}>
                        <Pressable accessibilityRole="button"
                          accessibilityLabel={`${event.title}, ${formatTime(event.start,day.timeZone)} to ${formatTime(event.end,day.timeZone)}`}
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
                          style={{flex:1,minWidth:0}}
                          {...{className:joinClasses("overflow-hidden rounded-control border border-border bg-surface-raised p-2",selected&&"border-accent bg-surface-selected")}}>
                          {renderEvent?renderEvent(event,selected):<>
                            <Text numberOfLines={2} {...{className:"text-xs font-semibold text-text"}}>{event.title}</Text>
                            {height>40?<Text numberOfLines={1} {...{className:"text-xs text-text-muted"}}>{formatTime(event.start,day.timeZone)} – {formatTime(event.end,day.timeZone)}</Text>:null}
                            {event.kind?<Text numberOfLines={1} {...{className:"text-xs text-text-muted"}}>{event.kind}</Text>:null}
                            {event.status?<Text numberOfLines={1} {...{className:"text-xs text-text-muted"}}>{event.status}</Text>:null}
                            {event.recurrenceLabel?<Text numberOfLines={1} {...{className:"text-xs text-text-muted"}}>{event.recurrenceLabel}</Text>:null}
                            {event.conflict?<Text numberOfLines={1} {...{className:"text-xs text-danger"}}>Conflict</Text>:null}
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
                            <Text {...{className:"text-xs text-text-muted"}}>━━━━</Text>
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
                            <Text {...{className:"text-xs text-text-muted"}}>━━━━</Text>
                          </Pressable>
                        </Drag>
                      </>:null}
                    </View>;
                  })}

                  {columnNowOffset===null?null:<View pointerEvents="none" style={{position:"absolute",top:columnNowOffset,left:0,right:0,height:2,zIndex:20}} {...{className:"bg-accent"}}/>}
                </View>;
              })}
            </View>
          </ScrollView>
        </View>
      </ScrollView>
    </View>}
  </View>;
}
