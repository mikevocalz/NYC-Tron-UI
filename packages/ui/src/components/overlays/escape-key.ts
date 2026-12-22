/**
 * Escape for a web overlay that sits in a React Native Web `Modal`.
 *
 * React Native Web 0.21 closed the active `Modal` on the Escape keyup. 0.22
 * closes every active `Modal` on any Escape keydown no one has prevented: each
 * open Modal listens on the document, so one press would close a dialog and
 * the dialog under it together.
 *
 * The overlay that holds focus prevents the keydown, which every 0.22 Modal
 * listener skips, and closes itself when the key is released, as 0.21 did.
 * The release stops at the window, before the document, so a 0.21 Modal
 * listener cannot close the overlay underneath once this one is gone.
 */
export function closeOnEscapeRelease(
  event:{preventDefault?:()=>void;stopPropagation?:()=>void},
  data:{repeat?:boolean},
  close:()=>void,
):void{
  event.preventDefault?.();
  event.stopPropagation?.();
  if(data.repeat)return;
  const view=(globalThis as {window?:Window}).window;
  if(!view?.addEventListener){close();return;}
  pending?.();
  const release=(up:KeyboardEvent)=>{
    if(up.key!=="Escape")return;
    up.stopPropagation();
    disarm();
    close();
  };
  // Focus can leave the page between press and release; the next press re-arms.
  const disarm=()=>{
    view.removeEventListener("keyup",release,true);
    if(pending===disarm)pending=null;
  };
  view.addEventListener("keyup",release,true);
  pending=disarm;
}

let pending:(()=>void)|null=null;
