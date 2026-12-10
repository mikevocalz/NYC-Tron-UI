import {Platform} from "react-native";
import {Sheet as FallbackSheet} from "./Sheet.tsx";
import type {SheetProps} from "./Sheet.types.ts";

export type {SheetController,SheetProps,SheetSnapPoint} from "./Sheet.types.ts";

declare function require(id:"./Sheet.ios.js"):typeof import("./Sheet.ios.tsx");
declare function require(id:"./Sheet.android.js"):typeof import("./Sheet.android.tsx");

/** Neither native binding module may be initialized on the other platform. */
const Implementation=Platform.OS==="ios"?require("./Sheet.ios.js").Sheet
  :Platform.OS==="android"?require("./Sheet.android.js").Sheet:FallbackSheet;
export function Sheet(props:SheetProps){return <Implementation {...props}/>;}
