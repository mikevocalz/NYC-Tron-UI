import {createStore,type StoreApi} from "zustand/vanilla";

/** One control that can hold scope focus. */
export interface FocusScopeItem {
  readonly id:string;
  readonly disabled?:boolean;
  /** Enter, Space, a wheel press or a select button. */
  readonly onActivate?:()=>void;
  /** Called after the item takes focus; FocusScope moves the screen reader here. */
  readonly onFocus?:()=>void;
}

export interface FocusScopeState {
  /** Items in the order they registered (mount order). */
  readonly items:readonly FocusScopeItem[];
  /** The focused item, or null before anything is focused. */
  readonly focused:string|null;
}

/**
 * Roving focus that does not depend on DOM focus, for hosts that drive the
 * UI with a wheel or hardware keys (the R1's scroll wheel through
 * MediaInput, QNX and Marathon, which do not route key events to views).
 * The host calls `step`, `activate` and `back`; the provider maps the arrow
 * keys, Enter, Space and Escape onto the same calls where keys reach it.
 */
export interface FocusScope extends StoreApi<FocusScopeState> {
  /** Adds or replaces an item by id. Returns the unregister function. */
  register(item:FocusScopeItem):()=>void;
  /** Focuses `id` if it is registered and enabled. Returns whether focus moved. */
  focus(id:string):boolean;
  /** Moves `delta` enabled items along, wrapping. Starts at the first or last item when nothing is focused. */
  step(delta:number):string|null;
  /** Runs the focused item's onActivate. Returns whether one ran. */
  activate():boolean;
  /** Runs the scope's onBack (Escape, the back button). Returns whether one ran. */
  back():boolean;
}

export interface FocusScopeOptions {
  readonly onBack?:()=>void;
  /** Wrap from the last item to the first and back. @default true */
  readonly wrap?:boolean;
}

export function createFocusScope({onBack,wrap=true}:FocusScopeOptions={}):FocusScope{
  const store=createStore<FocusScopeState>(()=>({items:[],focused:null}));
  const enabled=()=>store.getState().items.filter(item=>!item.disabled);
  const moveTo=(item:FocusScopeItem|undefined)=>{
    if(!item)return null;
    if(store.getState().focused!==item.id)store.setState({focused:item.id});
    item.onFocus?.();
    return item.id;
  };
  return {
    ...store,
    register(item){
      if(!item.id)throw new TypeError("A focus scope item needs an id");
      const items=store.getState().items;
      const at=items.findIndex(existing=>existing.id===item.id);
      store.setState({items:at<0?[...items,item]:items.map((existing,i)=>i===at?item:existing)});
      return ()=>{
        const {items:now,focused}=store.getState();
        if(!now.includes(item))return;
        store.setState({items:now.filter(existing=>existing!==item),focused:focused===item.id?null:focused});
      };
    },
    focus(id){
      const item=enabled().find(candidate=>candidate.id===id);
      return moveTo(item)!==null;
    },
    step(delta){
      if(!Number.isInteger(delta))throw new RangeError("Focus scope step must be a whole number");
      const list=enabled();
      if(!list.length||delta===0)return store.getState().focused;
      const at=list.findIndex(item=>item.id===store.getState().focused);
      if(at<0)return moveTo(delta>0?list[0]:list[list.length-1]);
      const next=at+delta;
      const index=wrap?((next%list.length)+list.length)%list.length:Math.max(0,Math.min(list.length-1,next));
      return moveTo(list[index]);
    },
    activate(){
      const {focused}=store.getState();
      const item=enabled().find(candidate=>candidate.id===focused);
      if(!item?.onActivate)return false;
      item.onActivate();
      return true;
    },
    back(){
      if(!onBack)return false;
      onBack();
      return true;
    },
  };
}

/**
 * The scope call for a key, or null for a key the scope does not use. Tab is
 * left alone so it still moves between the scope and the rest of the page.
 */
export function focusScopeKey(key:string):{step:number}|"activate"|"back"|null{
  if(key==="ArrowDown"||key==="ArrowRight")return {step:1};
  if(key==="ArrowUp"||key==="ArrowLeft")return {step:-1};
  if(key==="Enter"||key===" "||key==="Spacebar")return "activate";
  if(key==="Escape")return "back";
  return null;
}
