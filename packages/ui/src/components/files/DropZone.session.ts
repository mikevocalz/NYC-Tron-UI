import { acceptsFile } from "./drop-model.ts";
import type { DropAsset, DropAssets, DropZoneProps } from "./DropZone.types.ts";

type Target = Parameters<NonNullable<DropZoneProps["dropSource"]>["subscribe"]>[0];

/** One attachment per mounted shell target. Invalidate pending reads on detach. */
export function createDropSession(props:()=>DropZoneProps, setActive:(active:boolean)=>void) {
  let live=true, active=false;
  let detach:(()=>void)|undefined;
  function leave(){
    if (!active) return;
    active=false;
    setActive(false);
    props().onExit?.();
  }
  function error(reason:unknown){
    if (live) props().onDocumentError?.(reason instanceof Error ? reason : new Error(String(reason)));
  }
  async function drop({assets}:DropAssets) {
    if (!live) return;
    leave();
    const {accept, allowedMimeTypes, includeBase64, readDataURL}=props();
    const result:DropAsset[]=[];
    for (const asset of assets) {
      if (!live) return;
      if (!acceptsFile(asset,accept,allowedMimeTypes)) continue;
      const {base64,...file}=asset;
      if (!includeBase64 || (file.text!==undefined && !file.uri)) {
        result.push(file);
        continue;
      }
      try {
        const url=base64 ?? (file.uri && readDataURL ? await readDataURL(file.uri) : undefined);
        if (!url || !/^data:[^,]*;base64,/i.test(url)) throw new Error("Expected a base64 data URL");
        result.push({...file,base64:url});
      } catch (reason) { error(reason); }
    }
    if (live && result.length) props().onDrop?.({assets:result});
  }
  return {
    drop,
    attach(target:Target) {
      detach=props().dropSource?.subscribe(target,{
        enter(){
          if (!live || active) return;
          active=true;
          setActive(true);
          props().onEnter?.();
        },
        leave,drop,error(reason){leave();error(reason);},
      });
    },
    dispose() {
      if (!live) return;
      live=false;
      try { detach?.(); } finally { leave(); }
    },
  };
}
