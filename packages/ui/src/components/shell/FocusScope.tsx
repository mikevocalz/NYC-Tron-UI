import {createContext,useContext,useLayoutEffect,useRef,type ReactNode} from "react";
import {Platform,View,type ViewProps} from "react-native";
import {useStore} from "zustand";
import {focusForScreenReader} from "./screen-reader-focus.ts";
import {createFocusScope,focusScopeKey,type FocusScope as FocusScopeStore} from "./focus-scope.ts";

export {createFocusScope,focusScopeKey} from "./focus-scope.ts";
export type {FocusScope as FocusScopeStore,FocusScopeItem,FocusScopeOptions,FocusScopeState} from "./focus-scope.ts";

type KeyEvent=Parameters<NonNullable<ViewProps["onKeyDown"]>>[0];

const ScopeContext=createContext<FocusScopeStore|null>(null);

// Keys reach views on the web; the Qt hosts get the same handler for builds
// that forward keys to views. The R1 wheel calls the scope directly.
const keyHost=Platform.OS==="web"||String(Platform.OS)==="qnx"||String(Platform.OS)==="marathon";

export interface FocusScopeProps extends Omit<ViewProps,"children"> {
  /** From `createFocusScope()`, owned by the screen so the wheel handler can reach it. */
  scope:FocusScopeStore;
  children?:ReactNode;
}

/**
 * Groups controls that a wheel or hardware keys move through. Arrow keys
 * step, Enter and Space activate, and Escape calls the scope's onBack where
 * key events reach the view. Elsewhere the app calls `scope.step(±1)`,
 * `scope.activate()` and `scope.back()` from its input source.
 */
export function FocusScope({scope,children,onKeyDown,...rest}:FocusScopeProps){
  const keys=(event:KeyEvent)=>{
    onKeyDown?.(event);
    const data=(event.nativeEvent??event) as unknown as {key?:string};
    const call=focusScopeKey(data.key??"");
    if(!call)return;
    const handled=call==="activate"?scope.activate():call==="back"?scope.back():(scope.step(call.step),true);
    if(handled){event.preventDefault?.();event.stopPropagation?.();}
  };
  return <ScopeContext.Provider value={scope}>
    <View {...rest} {...(keyHost?{onKeyDown:keys}:{})}>{children}</View>
  </ScopeContext.Provider>;
}

/** The nearest FocusScope's store, or null outside one. */
export function useFocusScope():FocusScopeStore|null{
  return useContext(ScopeContext);
}

export interface UseFocusItemOptions {
  id:string;
  disabled?:boolean;
  onActivate?:()=>void;
}

/**
 * Registers a control with the nearest FocusScope. Returns whether it holds
 * scope focus, the class to draw the focus ring with, and a ref to put on
 * the control so the screen reader follows the wheel. Outside a scope it
 * returns `focused: false` and does nothing.
 */
export function useFocusItem({id,disabled=false,onActivate}:UseFocusItemOptions){
  const scope=useFocusScope();
  const target=useRef<unknown>(null);
  const latest=useRef(onActivate);
  useLayoutEffect(()=>{latest.current=onActivate;});
  useLayoutEffect(()=>scope?.register({
    id,disabled,
    onActivate:()=>latest.current?.(),
    onFocus:()=>{focusForScreenReader(target.current);},
  }),[scope,id,disabled]);
  const focused=useStore(scope??NO_SCOPE,state=>state.focused===id);
  return {focused,ringClassName:focused?"ring-2 ring-focus":"",ref:target};
}

// An empty scope so useStore runs unconditionally outside a FocusScope.
const NO_SCOPE=createFocusScope();
