/*
 * Month arithmetic adapted from Universal Spatial Starter packages/ui/calendar-date.ts
 * (33ede201399ac3d54e78a3f4e39d8cca9489dc69, MIT).
 * Copyright (c) 2026 Michael Allen; Copyright (c) 2025 Gursel Cakar.
 *
 * Civil dates are `YYYY-MM-DD` strings in the proleptic Gregorian calendar.
 * Every step is plain calendar arithmetic, never a Date in UTC or the device
 * zone, so a day never shifts across a time-zone or daylight-saving boundary.
 */
const DAY=/^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_DAYS=[31,28,31,30,31,30,31,31,30,31,30,31] as const;

export type Weekday=0|1|2|3|4|5|6;
export interface CivilParts { year:number; month:number; day:number }
export interface MonthCell {
  /** The civil date in this cell. */
  date:string;
  /** False for the leading and trailing days of the neighbouring months. */
  inMonth:boolean;
}

const leap=(year:number)=>year%4===0&&(year%100!==0||year%400===0);
export const daysInMonth=(year:number,month:number):number=>MONTH_DAYS[month-1]!+(month===2&&leap(year)?1:0);
const pad=(value:number,width=2)=>String(value).padStart(width,"0");
export const formatCivil=({year,month,day}:CivilParts):string=>`${pad(year,4)}-${pad(month)}-${pad(day)}`;

export function parseCivil(value:string):CivilParts|undefined{
  const match=DAY.exec(value);
  if(!match)return undefined;
  const year=Number(match[1]),month=Number(match[2]),day=Number(match[3]);
  if(year<1||month<1||month>12||day<1||day>daysInMonth(year,month))return undefined;
  return {year,month,day};
}
export const isCivilDay=(value:string):boolean=>parseCivil(value)!==undefined;

/** Sakamoto's method: 0 is Sunday. */
export function weekdayOf({year,month,day}:CivilParts):Weekday{
  const t=[0,3,2,5,0,3,5,1,4,6,2,4] as const;
  const y=month<3?year-1:year;
  return ((y+Math.floor(y/4)-Math.floor(y/100)+Math.floor(y/400)+t[month-1]!+day)%7) as Weekday;
}

/** Moves by whole days. Throws when the result leaves years 1 to 9999. */
export function addDays(value:string,delta:number):string{
  const start=parseCivil(value);
  if(!start||!Number.isInteger(delta))throw new RangeError("addDays needs a civil date and a whole number of days");
  let {year,month,day}=start;
  day+=delta;
  while(day<1){
    month--; if(month<1){month=12;year--;}
    day+=daysInMonth(year,month);
  }
  while(day>daysInMonth(year,month)){
    day-=daysInMonth(year,month);
    month++; if(month>12){month=1;year++;}
  }
  if(year<1||year>9999)throw new RangeError("Civil dates run from year 1 to 9999");
  return formatCivil({year,month,day});
}

/** Moves by calendar months and keeps the day where the target month has it (Jan 31 + 1 month = Feb 28 or 29). */
export function addMonths(value:string,delta:number):string{
  const start=parseCivil(value);
  if(!start||!Number.isInteger(delta))throw new RangeError("addMonths needs a civil date and a whole number of months");
  const index=start.year*12+(start.month-1)+delta;
  const year=Math.floor(index/12),month=index%12+1;
  if(year<1||year>9999)throw new RangeError("Civil dates run from year 1 to 9999");
  return formatCivil({year,month,day:Math.min(start.day,daysInMonth(year,month))});
}

export const monthKey=(value:string):string=>value.slice(0,7);
export const firstOfMonth=(value:string):string=>monthKey(value)+"-01";

/** Six rows of seven civil dates, starting on `weekStartsOn`. Six rows keep the grid height constant between months. */
export function monthMatrix(month:string,weekStartsOn:Weekday=0):MonthCell[][]{
  const first=parseCivil(firstOfMonth(month));
  if(!first)throw new RangeError("monthMatrix needs a civil date");
  const lead=(weekdayOf(first)-weekStartsOn+7)%7;
  const start=addDays(formatCivil(first),-lead);
  const key=monthKey(month);
  return Array.from({length:6},(_,row)=>Array.from({length:7},(_,column)=>{
    const date=addDays(start,row*7+column);
    return {date,inMonth:monthKey(date)===key};
  }));
}

export interface CivilBounds { min?:string; max?:string }
export function checkBounds({min,max}:CivilBounds):void{
  if((min!==undefined&&!isCivilDay(min))||(max!==undefined&&!isCivilDay(max))||(min!==undefined&&max!==undefined&&min>max)){
    throw new RangeError("Calendar bounds must be civil dates in chronological order");
  }
}
export const withinBounds=(date:string,{min,max}:CivilBounds):boolean=>
  isCivilDay(date)&&(min===undefined||date>=min)&&(max===undefined||date<=max);

/**
 * The day a grid key moves focus to (WAI-ARIA APG date picker grid). Arrows
 * move by a day or a week, Home and End to the start and end of the week,
 * PageUp and PageDown by a month, with Shift by a year. Horizontal arrows
 * follow reading direction. The result is clamped to the bounds. Returns
 * null for any other key.
 */
export function gridKeyTarget(
  focused:string,key:string,
  {rtl=false,shift=false,weekStartsOn=0 as Weekday,bounds={} as CivilBounds}={},
):string|null{
  const parts=parseCivil(focused);
  if(!parts)return null;
  let next:string;
  try{
    switch(key){
      case "ArrowLeft":next=addDays(focused,rtl?1:-1);break;
      case "ArrowRight":next=addDays(focused,rtl?-1:1);break;
      case "ArrowUp":next=addDays(focused,-7);break;
      case "ArrowDown":next=addDays(focused,7);break;
      case "Home":next=addDays(focused,-((weekdayOf(parts)-weekStartsOn+7)%7));break;
      case "End":next=addDays(focused,6-((weekdayOf(parts)-weekStartsOn+7)%7));break;
      case "PageUp":next=addMonths(focused,shift?-12:-1);break;
      case "PageDown":next=addMonths(focused,shift?12:1);break;
      default:return null;
    }
  }catch{
    return focused;
  }
  if(bounds.min!==undefined&&next<bounds.min)return bounds.min;
  if(bounds.max!==undefined&&next>bounds.max)return bounds.max;
  return next;
}

/** The day that holds the grid's tab stop: the selection, else today, else the first day of the month, moved inside the bounds. */
export function initialFocus(value:string|undefined,today:string,bounds:CivilBounds):string{
  const pick=value&&isCivilDay(value)?value:today;
  if(bounds.min!==undefined&&pick<bounds.min)return bounds.min;
  if(bounds.max!==undefined&&pick>bounds.max)return bounds.max;
  return pick;
}

/** Today in the device's calendar, as the civil date the user sees on their clock. */
export function civilToday(now:Date=new Date()):string{
  return formatCivil({year:now.getFullYear(),month:now.getMonth()+1,day:now.getDate()});
}
