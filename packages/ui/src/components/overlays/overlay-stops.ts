/**
 * A selector alone includes hidden descendants, disabled fieldset children
 * and buttons with a negative tab index. Because the trap cancels Tab, an
 * attempt to focus one of these can leave the user stuck on the same control.
 * Recompute on each keypress so toggling a section takes effect immediately.
 */
export function overlayStops(root:HTMLElement|null,selector:string):HTMLElement[]{
  if(!root||typeof root.querySelectorAll!=="function")return [];
  return Array.from(root.querySelectorAll<HTMLElement>(selector)).filter(element=>{
    if(element.tabIndex<0||element.matches(":disabled"))return false;
    if(element.closest('[hidden],[inert],[aria-hidden="true"],[aria-disabled="true"]'))return false;
    if(!element.getClientRects().length)return false;
    return element.ownerDocument.defaultView?.getComputedStyle(element).visibility==="visible";
  });
}
