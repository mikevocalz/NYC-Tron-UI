/** Enabled destination order is independent of text direction on a vertical rail. */
export function nextRailTab(enabled:readonly number[], current:number, key:string):number|undefined {
  if(!enabled.length)return undefined;
  if(key==="Home")return enabled[0];
  if(key==="End")return enabled[enabled.length-1];
  if(key!=="ArrowUp"&&key!=="ArrowDown")return undefined;
  const from=enabled.indexOf(current);
  if(from<0)return key==="ArrowDown"?enabled[0]:enabled[enabled.length-1];
  const delta=key==="ArrowDown"?1:-1;
  return enabled[(from+delta+enabled.length)%enabled.length];
}

export function railTabStop(enabled:readonly number[], focused:number, selected:number):number|undefined {
  if(enabled.includes(focused))return focused;
  if(enabled.includes(selected))return selected;
  return enabled[0];
}
