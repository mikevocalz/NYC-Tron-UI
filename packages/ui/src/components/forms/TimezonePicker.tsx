/*
 * Interaction adapted from Universal Spatial Starter packages/ui/admin/content.web.tsx
 * (33ede201399ac3d54e78a3f4e39d8cca9489dc69, MIT).
 * Copyright (c) 2026 Michael Allen; Copyright (c) 2025 Gursel Cakar.
 * NYC-Tron adapts it to the shared SearchBar and Select without a dashboard dependency.
 */
import {useMemo,useSyncExternalStore} from "react";
import {Text,View} from "react-native";
import {Select} from "../Select.tsx";
import {joinClasses} from "../styles.ts";
import {useLocalStore} from "../useLocalStore.ts";
import {SearchBar} from "./SearchBar.tsx";
import {fallbackTimezones,runtimeTimezones,timezoneChoices} from "./search-timezone-model.ts";

export interface TimezonePickerProps {
  /** An IANA ID, retained verbatim even when it is an older alias. Empty string is unselected. */
  value:string;
  onChange:(zone:string)=>void;
  /** Explicit allowed choices in caller order. A valid existing value is retained while filtering. */
  zones?:readonly string[];
  locale?:string;
  formatZoneLabel?:(zone:string,locale?:string)=>string;
  label?:string;
  searchLabel?:string;
  clearSearchLabel?:string;
  placeholder?:string;
  noMatchesLabel?:string;
  disabled?:boolean;
  className?:string;
}

const clientZones=runtimeTimezones();
const subscribe=()=>()=>{};
const clientSnapshot=()=>clientZones;
const serverSnapshot=()=>fallbackTimezones;
const defaultLabel=(zone:string)=>zone.replaceAll("_"," ");

export function TimezonePicker({
  value,onChange,zones,locale,formatZoneLabel=defaultLabel,label="Time zone",searchLabel="Search time zones",
  clearSearchLabel="Clear search",placeholder="Choose a time zone",noMatchesLabel="No matching time zones",
  disabled=false,className,
}:TimezonePickerProps){
  const runtimeZones=useSyncExternalStore(subscribe,clientSnapshot,serverSnapshot);
  const [query,store]=useLocalStore(()=>"");
  const {options,matches}=useMemo(()=>timezoneChoices({
    zones:zones??runtimeZones,value,query,locale,labelFor:zone=>formatZoneLabel(zone,locale),
  }),[zones,runtimeZones,value,query,locale,formatZoneLabel]);
  return (
    <View {...{className:joinClasses("gap-3",className)}}>
      <SearchBar value={query} onChangeText={store.set} label={searchLabel} clearLabel={clearSearchLabel} disabled={disabled}/>
      <Select options={options} value={value} label={label} placeholder={placeholder} disabled={disabled}
        onValueChange={zone=>{if(!disabled&&matches.includes(zone))onChange(zone);}}/>
      {matches.length===0?<Text role="status" aria-live="polite" accessibilityLiveRegion="polite"
        {...{className:"text-sm text-text-muted"}}>{noMatchesLabel}</Text>:null}
    </View>
  );
}
