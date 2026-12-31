/*
 * Adapted from Universal Spatial Starter packages/ui/CalendarMonthGrid.tsx
 * (33ede201399ac3d54e78a3f4e39d8cca9489dc69, MIT).
 * Copyright (c) 2026 Michael Allen; Copyright (c) 2025 Gursel Cakar.
 * NYC-Tron keeps the controlled civil value and the 44pt day target, adds the
 * WAI-ARIA date grid keyboard model, locale labels and week start, and uses
 * the app's semantic tokens instead of the Starter preset. Days can carry an
 * item count, shown as a dot and read out with the day's name.
 */
import {useId,useLayoutEffect,useRef,type ComponentRef} from "react";
import {I18nManager,Platform,Pressable,Text,View,type Role} from "react-native";
import {joinClasses} from "../styles.ts";
import {useLocalStore} from "../useLocalStore.ts";
import {domIsRTL,isModified,webKey} from "./choice-keys.ts";
import {
  addMonths,checkBounds,civilToday,firstOfMonth,gridKeyTarget,initialFocus,isCivilDay,monthKey,monthMatrix,
  parseCivil,withinBounds,type Weekday,
} from "./calendar-month-model.ts";

export interface CalendarMonthGridLabels {
  /** @default "Previous month" */
  previousMonth?:string;
  /** @default "Next month" */
  nextMonth?:string;
  /**
   * Text appended to a marked day's accessible name, after a comma. Receives
   * the day's count from {@linkcode CalendarMonthGridProps.markedDates}.
   * @default count => count === 1 ? "1 event" : `${count} events`
   */
  events?:(count:number)=>string;
}

export interface CalendarMonthGridProps {
  /** Group name, shown above the month. */
  label:string;
  /** Selected civil date, `YYYY-MM-DD`. An empty string or undefined means nothing is selected. */
  value?:string;
  onValueChange:(date:string)=>void;
  /**
   * Called with the first day of the newly shown month, `YYYY-MM-01`, when the
   * month buttons, keyboard navigation or a press on a neighbouring month's day
   * move the grid to another month. Not called on the first render, or when a
   * new {@linkcode CalendarMonthGridProps.value} moves the grid. Use it to keep
   * a host header or {@linkcode CalendarMonthGridProps.markedDates} in step.
   */
  onVisibleMonthChange?:(month:string)=>void;
  /** Inclusive civil bounds. Days outside them stay visible and cannot be chosen. */
  minimumDate?:string;
  maximumDate?:string;
  /** The day marked as today. Defaults to the device's calendar date. */
  today?:string;
  /** 0 is Sunday. @default 0 */
  weekStartsOn?:Weekday;
  /** BCP 47 locale for the month title, weekday names and day names. Defaults to the runtime's. */
  locale?:string;
  /**
   * Item counts keyed by civil date, `YYYY-MM-DD`. A day with a count above 0
   * shows a dot under its number, and its accessible name ends with
   * {@linkcode CalendarMonthGridLabels.events}. 0 or a missing key means no
   * items. A count must be a whole number of 0 or more.
   * @throws RangeError when a visible day's count is negative or not a whole number.
   */
  markedDates?:Readonly<Record<string,number>>;
  labels?:CalendarMonthGridLabels;
  disabled?:boolean;
  className?:string;
  testID?:string;
}

type DayRef=ComponentRef<typeof Pressable>;
// Hermes on QNX may be built without ICU. Keep the civil calendar usable
// without an Intl polyfill, and avoid Date.UTC interpreting 1..99 as 1901..1999.
const MONTH_DATE=(date:string)=>{
  const p=parseCivil(date)!;
  const day=new Date(0);
  day.setUTCFullYear(p.year,p.month-1,p.day);
  day.setUTCHours(12);
  return day;
};
const months="January February March April May June July August September October November December".split(" ");
const weekdays="Sunday Monday Tuesday Wednesday Thursday Friday Saturday".split(" ");
function format(locale:string|undefined,options:Intl.DateTimeFormatOptions){
  if(typeof Intl!=="undefined"&&typeof Intl.DateTimeFormat==="function"){
    return new Intl.DateTimeFormat(locale,{...options,timeZone:"UTC",calendar:"gregory"});
  }
  return {format(day:Date){
    const name=weekdays[day.getUTCDay()]!;
    if(!options.month)return options.weekday==="narrow"?name[0]!:name;
    const month=months[day.getUTCMonth()]!;
    return options.day?`${name}, ${month} ${day.getUTCDate()}, ${day.getUTCFullYear()}`:`${month} ${day.getUTCFullYear()}`;
  }};
}

// Gregorian weekdays repeat every 400 years. At the two calendar edges,
// use a complete cycle for layout and leave out-of-range cells blank.
function visibleWeeks(month:string,start:Weekday){
  const delta=month.startsWith("0001")?400:month.startsWith("9999")?-400:0;
  if(!delta)return monthMatrix(month,start);
  const shifted=String(Number(month.slice(0,4))+delta).padStart(4,"0")+month.slice(4);
  return monthMatrix(shifted,start).map(week=>week.map(cell=>{
    const year=Number(cell.date.slice(0,4))-delta;
    return {...cell,date:year<1||year>9999?"":String(year).padStart(4,"0")+cell.date.slice(4)};
  }));
}

const eventCount=(count:number)=>count===1?"1 event":`${count} events`;
function markCount(marks:Readonly<Record<string,number>>|undefined,date:string){
  const count=marks?.[date];
  if(count===undefined)return 0;
  if(!Number.isSafeInteger(count)||count<0)throw new RangeError(`CalendarMonthGrid markedDates["${date}"] must be a whole number of 0 or more`);
  return count;
}

function Chevron({direction}:{direction:"previous"|"next"}){
  // Two border edges of a rotated square; borders survive forced colors.
  return <View aria-hidden importantForAccessibility="no-hide-descendants"
    style={{width:8,height:8,borderTopWidth:2,borderLeftWidth:2,transform:[{rotate:direction==="previous"?"-45deg":"135deg"}]}}
    {...{className:"border-text"}}/>;
}

/**
 * Inline month of civil dates. Tab reaches one day; the arrow keys, Home,
 * End, PageUp and PageDown move it, and Enter or Space chooses it. The app
 * owns the selected value, its time zone and what a date means.
 */
export function CalendarMonthGrid({
  label,value,onValueChange,onVisibleMonthChange,minimumDate,maximumDate,today=civilToday(),weekStartsOn=0,locale,markedDates,labels,disabled=false,className,testID,
}:CalendarMonthGridProps){
  const bounds={min:minimumDate,max:maximumDate};
  checkBounds(bounds);
  if(!isCivilDay(today))throw new RangeError("CalendarMonthGrid needs a civil `today`");
  const selected=value&&isCivilDay(value)?value:undefined;
  const [state,store]=useLocalStore(()=>({focused:initialFocus(selected,today,bounds),forValue:selected,moveFocus:false}));
  // Reconcile the roving tab stop even when only the allowed range changes.
  const focused=initialFocus(state.forValue===selected?state.focused:selected,today,bounds);
  const days=useRef(new Map<string,DayRef>());
  useLayoutEffect(()=>{
    if(!state.moveFocus&&state.focused===focused&&state.forValue===selected)return;
    store.set({focused,forValue:selected,moveFocus:false});
    if(state.moveFocus&&!disabled)(days.current.get(focused) as {focus?:()=>void}|undefined)?.focus?.();
  },[state,focused,selected,disabled,store]);
  const titleId=useId();
  const month=firstOfMonth(focused);
  const move=(date:string,moveFocus:boolean)=>{
    // Read the store, not this render's month: a press on a neighbouring
    // month's day focuses and then chooses it within one render.
    const shown=firstOfMonth(store.get().focused);
    store.set({focused:date,forValue:selected,moveFocus});
    const next=firstOfMonth(date);
    if(next!==shown)onVisibleMonthChange?.(next);
  };
  const stepMonth=(delta:number)=>{
    const target=addMonths(focused,delta);
    move(minimumDate!==undefined&&target<minimumDate?minimumDate:maximumDate!==undefined&&target>maximumDate?maximumDate:target,false);
  };
  const previousEnabled=!disabled&&month!=="0001-01-01"&&(minimumDate===undefined||monthKey(addMonths(month,-1))>=monthKey(minimumDate));
  const nextEnabled=!disabled&&month!=="9999-12-01"&&(maximumDate===undefined||monthKey(addMonths(month,1))<=monthKey(maximumDate));
  const title=format(locale,{month:"long",year:"numeric"}).format(MONTH_DATE(month));
  const dayName=format(locale,{weekday:"long",year:"numeric",month:"long",day:"numeric"});
  const weekdayShort=format(locale,{weekday:"narrow"});
  const weekdayLong=format(locale,{weekday:"long"});
  const matrix=visibleWeeks(month,weekStartsOn);
  const choose=(date:string)=>{
    if(disabled||!withinBounds(date,bounds))return;
    move(date,false);
    if(date!==selected)onValueChange(date);
  };
  const onKeyDown=(date:string)=>(event:unknown)=>{
    const k=webKey(event);
    if(isModified(k))return;
    const rtl=domIsRTL(k.currentTarget)||I18nManager.isRTL;
    const target=gridKeyTarget(date,k.key,{rtl,shift:k.shiftKey,weekStartsOn,bounds});
    if(target===null)return;
    k.preventDefault();
    move(target,true);
  };
  const navButton=(direction:"previous"|"next",enabled:boolean,name:string)=>(
    <Pressable accessibilityRole="button" aria-label={name} accessibilityLabel={name}
      disabled={!enabled} accessibilityState={{disabled:!enabled}} aria-disabled={!enabled}
      onPress={()=>stepMonth(direction==="previous"?-1:1)}
      style={{minWidth:44,minHeight:44}}
      {...{className:joinClasses("items-center justify-center rounded-control border border-transparent hover:bg-surface-sunken focus-visible:ring-2 focus-visible:ring-focus",!enabled&&"opacity-40")}}>
      <Chevron direction={direction}/>
    </Pressable>
  );
  return (
    <View role="group" aria-labelledby={titleId} testID={testID}
      {...{className:joinClasses("gap-2 rounded-card border border-border bg-surface-raised p-3",disabled&&"opacity-60",className)}}>
      <Text {...{className:"text-sm font-medium text-text"}}>{label}</Text>
      <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between"}}>
        {navButton("previous",previousEnabled,labels?.previousMonth??"Previous month")}
        <Text nativeID={titleId} id={titleId} aria-live="polite" {...{className:"text-base font-semibold text-text"}}>{title}</Text>
        {navButton("next",nextEnabled,labels?.nextMonth??"Next month")}
      </View>
      <View {...{role:Platform.OS==="web"?"grid":undefined}} aria-labelledby={titleId}>
        <View role="row" style={{flexDirection:"row"}}>
          {matrix[1]!.map(({date})=>{
            const day=MONTH_DATE(date);
            return <View key={date} role="columnheader" aria-label={weekdayLong.format(day)} style={{flex:1,alignItems:"center",paddingVertical:4}}>
              <Text aria-hidden {...{className:"text-xs text-text-muted"}}>{weekdayShort.format(day)}</Text>
            </View>;
          })}
        </View>
        {matrix.map((week,row)=>(
          <View key={week[0]!.date||row} role="row" style={{flexDirection:"row"}}>
            {week.map(({date,inMonth},column)=>{
              if(!date)return <View key={column} aria-hidden style={{flex:1,minWidth:40}}/>;
              const isSelected=date===selected;
              const isToday=date===today;
              const enabled=!disabled&&withinBounds(date,bounds);
              const count=markCount(markedDates,date);
              const name=count>0
                ?`${dayName.format(MONTH_DATE(date))}, ${(labels?.events??eventCount)(count)}`
                :dayName.format(MONTH_DATE(date));
              const web=Platform.OS==="web"
                // RN Web renders any ARIA role; RN's Role type lists `cell` but not `gridcell`.
                ?{role:"gridcell" as unknown as Role,tabIndex:(date===focused&&enabled?0:-1) as 0|-1,"aria-selected":isSelected,onKeyDown:onKeyDown(date)}
                :{accessibilityRole:"button" as const};
              return (
                <Pressable key={date} {...web}
                  ref={node=>{if(node)days.current.set(date,node);else days.current.delete(date);}}
                  aria-label={name} accessibilityLabel={name}
                  aria-current={isToday?"date":undefined}
                  aria-disabled={!enabled}
                  accessibilityState={{selected:isSelected,disabled:!enabled}}
                  disabled={!enabled}
                  onFocus={()=>{if(date!==focused)move(date,false);}}
                  onPress={()=>choose(date)}
                  style={{flex:1,minHeight:44,minWidth:40}}
                  {...{className:joinClasses(
                    "items-center justify-center rounded-control border focus-visible:ring-2 focus-visible:ring-focus motion-reduce:transition-none",
                    isSelected?"bg-primary border-primary":isToday?"border-text bg-transparent":"border-transparent",
                    enabled&&!isSelected&&"hover:bg-surface-sunken",
                    !enabled&&"opacity-40",
                  )}}>
                  <Text {...{className:joinClasses("text-sm",isSelected?"font-semibold text-on-primary":inMonth?"text-text":"text-text-muted",isToday&&!isSelected&&"font-semibold")}}>
                    {Number(date.slice(8))}
                  </Text>
                  {count>0&&(
                    // Absolute, so the dot never changes the cell size or moves the number.
                    <View aria-hidden importantForAccessibility="no-hide-descendants"
                      style={{position:"absolute",bottom:5,left:"50%",marginLeft:-3,width:6,height:6,borderRadius:3}}
                      {...{className:joinClasses(isSelected?"bg-on-primary":"bg-primary","forced-colors:forced-color-adjust-none forced-colors:bg-[CanvasText]")}}/>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}
