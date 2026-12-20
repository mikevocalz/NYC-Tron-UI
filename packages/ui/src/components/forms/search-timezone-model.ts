export interface SearchClock<Timer> {
  start(callback:()=>void,delay:number):Timer;
  stop(timer:Timer):void;
}

/** One pending search per input. Tokens also guard delivery from a stale clock callback. */
export function createSearchDelivery<Timer>(send:(query:string)=>void,clock:SearchClock<Timer>) {
  let pending:{query:string;token:object;timer?:Timer}|undefined;
  function cancel(){
    if(!pending)return;
    const latest=pending;
    pending=undefined;
    if(latest.timer!==undefined)clock.stop(latest.timer);
  }
  function flush(){
    if(!pending)return;
    const query=pending.query;
    cancel();
    send(query);
  }
  function schedule(query:string,delay:number){
    cancel();
    if(!Number.isFinite(delay)||delay<=0){send(query);return;}
    const item:{query:string;token:object;timer?:Timer}={query,token:{}};
    pending=item;
    item.timer=clock.start(()=>{if(pending?.token===item.token)flush();},delay);
  }
  return {cancel,flush,schedule};
}

// Fixed server snapshot avoids differing Node/browser Intl timezone lists during hydration.
export const fallbackTimezones=[
  "UTC","America/New_York","America/Chicago","America/Denver","America/Los_Angeles",
  "Europe/London","Asia/Tokyo",
] as const;

export function runtimeTimezones(){
  try{
    if(typeof Intl!=="undefined"&&typeof Intl.supportedValuesOf==="function")return ["UTC",...Intl.supportedValuesOf("timeZone")];
  }catch{/* Runtimes that omit part of Intl use the stable fallback. */}
  return fallbackTimezones;
}

export function isIanaTimezone(zone:string):boolean {
  if(!zone||zone.trim()!==zone||zone.startsWith("+")||zone.startsWith("-"))return false;
  if(typeof Intl==="undefined"||typeof Intl.DateTimeFormat!=="function")return runtimeTimezones().some(id=>id===zone);
  try{new Intl.DateTimeFormat("en",{timeZone:zone});return true;}catch{return false;}
}

const validatedZoneLists=new WeakMap<readonly string[],string[]>();

export function timezoneChoices({
  zones,value,query,locale,labelFor,
}:{
  zones:readonly string[];value:string;query:string;locale?:string;labelFor:(zone:string)=>string;
}){
  const fold=(text:string)=>{
    const normalized=text.normalize("NFKD").replace(/\p{M}/gu,"");
    try{return normalized.toLocaleLowerCase(locale);}catch{return normalized.toLowerCase();}
  };
  const needle=fold(query.trim());
  // Retain the exact IDs and caller order; do not replace aliases with a
  // platform's resolvedOptions value or localized label.
  let valid=validatedZoneLists.get(zones);
  if(!valid){
    valid=[...new Set(zones)].filter(isIanaTimezone);
    validatedZoneLists.set(zones,valid);
  }
  const matches=valid.filter(zone=>!needle||fold(zone.replaceAll("_"," ")).includes(needle)
    ||fold(zone).includes(needle)||fold(labelFor(zone)).includes(needle));
  const retained=isIanaTimezone(value)&&!matches.includes(value)?[value]:[];
  return {matches,options:[...retained,...matches].map(zone=>({value:zone,label:labelFor(zone)}))};
}
