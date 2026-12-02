/*
 * Interaction adapted from Universal Spatial Starter packages/ui/SearchBar.tsx
 * (33ede201399ac3d54e78a3f4e39d8cca9489dc69, MIT).
 * Copyright (c) 2026 Michael Allen; Copyright (c) 2025 Gursel Cakar.
 * NYC-Tron uses its own TextField and Button, without an app preset.
 */
import {useId,useLayoutEffect,useRef,type ComponentRef} from "react";
import {View,type TextInput} from "react-native";
import {Button} from "../Button.tsx";
import {TextField} from "../TextField.tsx";
import {joinClasses} from "../styles.ts";
import {createSearchDelivery} from "./search-timezone-model.ts";

export interface SearchBarProps {
  id?:string;
  label?:string;
  value:string;
  /** Update the controlled input on every edit, without waiting for search. */
  onChangeText:(query:string)=>void;
  /** Query delivery. Cancelled when replaced, disabled or unmounted. */
  onSearch?:(query:string)=>void;
  /** Delay for onSearch only. Zero (default) delivers as the user types. */
  debounceMs?:number;
  /** Optional submit action. Any pending onSearch is delivered first. */
  onSubmit?:(query:string)=>void;
  onFocus?:()=>void;
  onBlur?:()=>void;
  placeholder?:string;
  clearLabel?:string;
  disabled?:boolean;
  className?:string;
}

export function SearchBar({
  id,label="Search",value,onChangeText,onSearch,debounceMs=0,onSubmit,onFocus,onBlur,
  placeholder,clearLabel="Clear search",disabled=false,className,
}:SearchBarProps){
  const generatedId=useId();
  const input=useRef<ComponentRef<typeof TextInput>>(null);
  const search=useRef(onSearch);
  useLayoutEffect(()=>{search.current=onSearch;},[onSearch]);
  const instance=useRef<ReturnType<typeof createSearchDelivery<ReturnType<typeof setTimeout>>>|null>(null);
  if(!instance.current)instance.current=createSearchDelivery(
    query=>search.current?.(query),
    {start:(callback,delay)=>setTimeout(callback,delay),stop:timer=>clearTimeout(timer)},
  );
  const delivery=instance.current;
  const expected=useRef<string|null>(null);
  const baseline=useRef({value,disabled,debounceMs,hasSearch:!!onSearch});
  useLayoutEffect(()=>{
    const prior=baseline.current,hasSearch=!!onSearch;
    if(disabled||prior.debounceMs!==debounceMs||prior.hasSearch!==hasSearch
      ||(prior.value!==value&&value!==expected.current))delivery.cancel();
    expected.current=null;
    baseline.current={value,disabled,debounceMs,hasSearch};
  },[value,disabled,debounceMs,onSearch,delivery]);
  useLayoutEffect(()=>()=>delivery.cancel(),[delivery]);
  function edit(query:string,now=false){
    if(disabled)return;
    expected.current=query;
    onChangeText(query);
    if(onSearch)delivery.schedule(query,now?0:debounceMs);
  }
  return (
    <View {...{className:joinClasses("flex-row flex-wrap items-end gap-2",className)}}>
      <View style={{flex:1,minWidth:0}}>
        <TextField ref={input} id={id??generatedId} label={label} role="searchbox" value={value} placeholder={placeholder}
          editable={!disabled} returnKeyType="search" autoCapitalize="none" autoCorrect={false}
          onFocus={onFocus} onBlur={onBlur} onChangeText={edit}
          onSubmitEditing={()=>{if(!disabled){delivery.flush();onSubmit?.(value);}}}/>
      </View>
      {value?<Button title={clearLabel} variant="secondary" disabled={disabled} onPress={()=>{edit("",true);input.current?.focus();}}/>:null}
    </View>
  );
}
