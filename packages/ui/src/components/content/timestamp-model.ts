export type TimestampFormat="relative"|"absolute"|"both";
export type TimestampDateStyle="full"|"long"|"medium"|"short";

const SECOND=1000,MINUTE=60*SECOND,HOUR=60*MINUTE,DAY=24*HOUR;

/** The largest unit that keeps the value at least one, rounded. Negative means the past. */
export function relativeParts(at:number,now:number):{value:number;unit:Intl.RelativeTimeFormatUnit}{
  const diff=at-now,abs=Math.abs(diff),sign=diff<0?-1:1;
  if(abs<MINUTE)return {value:sign*Math.round(abs/SECOND),unit:"second"};
  if(abs<HOUR)return {value:sign*Math.round(abs/MINUTE),unit:"minute"};
  if(abs<DAY)return {value:sign*Math.round(abs/HOUR),unit:"hour"};
  if(abs<30*DAY)return {value:sign*Math.round(abs/DAY),unit:"day"};
  if(abs<365*DAY)return {value:sign*Math.round(abs/(30*DAY)),unit:"month"};
  return {value:sign*Math.round(abs/(365*DAY)),unit:"year"};
}

export function timestampText({at,format,now,timeZone,dateStyle,locale}:{
  at:Date|number;format:TimestampFormat;now:Date|number;timeZone?:string;dateStyle:TimestampDateStyle;locale?:string;
}):{text:string;label?:string}{
  const ms=at instanceof Date?at.getTime():at;
  const reference=now instanceof Date?now.getTime():now;
  if(!Number.isFinite(ms)||!Number.isFinite(reference))throw new RangeError("Timestamp needs a valid time");
  const absolute=new Intl.DateTimeFormat(locale,{dateStyle,timeStyle:"short",timeZone}).format(new Date(ms));
  if(format==="absolute")return {text:absolute};
  const {value,unit}=relativeParts(ms,reference);
  const relative=new Intl.RelativeTimeFormat(locale,{numeric:"auto"}).format(value,unit);
  const text=format==="both"?`${relative} (${absolute})`:relative;
  return {text,label:format==="both"?text:`${relative}, ${absolute}`};
}
