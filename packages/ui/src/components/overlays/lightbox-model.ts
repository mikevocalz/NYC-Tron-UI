export function clampLightboxIndex(index:number,count:number):number {
  if(!Number.isFinite(index)||!Number.isFinite(count)||count<1)return 0;
  return Math.max(0,Math.min(Math.floor(count)-1,Math.trunc(index)));
}

export function lightboxArrowDelta(key:string,rtl:boolean):number {
  if(key==="ArrowLeft")return rtl?1:-1;
  if(key==="ArrowRight")return rtl?-1:1;
  return 0;
}

type Extent={width:number;height:number};

/** Fits a known aspect ratio within the available frame, without cropping. */
export function fitLightboxImage(available:Extent,image?:Extent):Extent {
  const bound=(value:number)=>Number.isFinite(value)?Math.max(1,value):1;
  const width=bound(available.width),height=bound(available.height);
  if(!image||![image.width,image.height].every(n=>Number.isFinite(n)&&n>0))return {width,height};
  const ratio=image.width/image.height;
  return {width:Math.min(width,height*ratio),height:Math.min(height,width/ratio)};
}
