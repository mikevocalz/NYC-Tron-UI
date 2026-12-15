/*
 * Adapted from Universal Spatial Starter packages/ui/Pagination.tsx
 * (33ede201399ac3d54e78a3f4e39d8cca9489dc69, MIT).
 * Copyright (c) 2026 Michael Allen; Copyright (c) 2025 Gursel Cakar.
 * NYC-Tron uses its own Button and Select, lets the app choose the compact
 * layout instead of guessing from window width, and takes localized labels.
 */
import {Text,View} from "react-native";
import {Button} from "../Button.tsx";
import {Select} from "../Select.tsx";
import {joinClasses} from "../styles.ts";
import {pageWindow,type PageWindow} from "./pagination-model.ts";

export interface PaginationLabels {
  /** Landmark name. @default "Pagination" */
  navigation?:string;
  /** @default "Previous" */
  previous?:string;
  /** @default "Next" */
  next?:string;
  /** @default "Rows per page" */
  pageSize?:string;
  /** Full status, e.g. "Showing 51–100 of 1,204". */
  range?:(window:PageWindow)=>string;
  /** Compact status, e.g. "Page 2 of 25". */
  page?:(window:PageWindow)=>string;
}

export interface PaginationProps {
  /** 1-based page from the app's query state. Out-of-range values show the nearest page. */
  page:number;
  pageSize:number;
  /** Authoritative row count. The page count derives from it. */
  totalCount:number;
  onPageChange:(page:number)=>void;
  /** Page-size choices. The size select appears only with `onPageSizeChange`. */
  pageSizeOptions?:readonly number[];
  onPageSizeChange?:(size:number)=>void;
  /** Page status plus Previous and Next only. The app decides when its chrome is compact. */
  compact?:boolean;
  /** Formats counts. Defaults to the runtime locale. */
  locale?:string;
  labels?:PaginationLabels;
  disabled?:boolean;
  className?:string;
  testID?:string;
}

/**
 * Previous and Next controls for app-owned paging, with the visible row range
 * and an optional page-size select. It never fetches or slices rows; pair it
 * with DataTable's controlled `pagination` or any other list.
 */
export function Pagination({
  page,pageSize,totalCount,onPageChange,pageSizeOptions,onPageSizeChange,compact=false,locale,labels,disabled=false,className,testID,
}:PaginationProps){
  const window=pageWindow({page,pageSize,totalCount});
  const number=new Intl.NumberFormat(locale);
  const status=compact
    ?(labels?.page??(w=>`Page ${number.format(w.page)} of ${number.format(w.pageCount)}`))(window)
    :(labels?.range??(w=>w.totalCount===0?"No rows":`Showing ${number.format(w.first)}–${number.format(w.last)} of ${number.format(w.totalCount)}`))(window);
  const sizes=pageSizeOptions?.length&&onPageSizeChange&&!compact?pageSizeOptions:undefined;
  return (
    // React Native Web gives every View z-index 0, so the page-size list can only
    // paint over the content after the bar if the bar itself stacks above it.
    <View role="navigation" aria-label={labels?.navigation??"Pagination"} testID={testID} style={{zIndex:1}}
      {...{className:joinClasses("w-full flex-row flex-wrap items-center justify-between gap-3 py-2",className)}}>
      <Text aria-live="polite" {...{className:"text-sm text-text-muted"}}>{status}</Text>
      <View {...{className:"flex-row flex-wrap items-end gap-2"}}>
        {sizes?<View style={{minWidth:144,zIndex:1}}>
          <Select label={labels?.pageSize??"Rows per page"} value={String(pageSize)} disabled={disabled}
            onValueChange={next=>{const size=Number(next);if(size!==pageSize)onPageSizeChange!(size);}}
            options={sizes.map(size=>({value:String(size),label:number.format(size)}))}/>
        </View>:null}
        <Button title={labels?.previous??"Previous"} variant="secondary" size="sm" disabled={disabled||!window.hasPrevious}
          onPress={()=>onPageChange(window.page-1)}/>
        <Button title={labels?.next??"Next"} variant="secondary" size="sm" disabled={disabled||!window.hasNext}
          onPress={()=>onPageChange(window.page+1)}/>
      </View>
    </View>
  );
}
