export interface NativeVideoStatus {sourceId:string;status:'loading'|'ready'|'playing'|'paused'|'ended'|'error';positionUs:number;durationUs:number;seekToken:string;error:string}
export interface NativeVideoPlayerProps {sourceId:string;uri:string;paused:boolean;muted?:boolean;volume?:number;rate?:number;seekTimeUs?:number;seekToken?:string;width:number;height:number;label:string;onStatus:(status:NativeVideoStatus)=>void}

/** Shared request validation for the native and browser players. */
export function assertVideoRequest({width,height,...props}:Omit<NativeVideoPlayerProps,'onStatus'>):void{
  if(props.seekTimeUs!==undefined&&!props.seekToken?.trim()||!props.sourceId.trim()||props.sourceId.length>256||!props.label.trim()||props.label.length>1024||props.uri.length>32768||!(/^(file|content|https?):\/\//.test(props.uri))||![width,height].every(n=>Number.isFinite(n)&&n>0&&n<=16384)||!Number.isFinite(props.volume??1)||(props.volume??1)<0||(props.volume??1)>1||!Number.isFinite(props.rate??1)||(props.rate??1)<.25||(props.rate??1)>4||!Number.isSafeInteger(props.seekTimeUs??0)||(props.seekTimeUs??0)<0||(props.seekToken?.length??0)>256)throw new RangeError('Invalid native video request');
}
