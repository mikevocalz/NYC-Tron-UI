import type {ReactNode} from "react";
import {Text, View} from "react-native";
import {List} from "../List.tsx";
import {StatusDot, type StatusDotTone} from "../feedback/StatusDot.tsx";
import {joinClasses} from "../styles.ts";

export type CheckResult =
  | {kind:"pass"}
  | {kind:"fail"|"info";count?:number}
  | {kind:"pending"}
  | {kind:"unavailable";reason:string};

export interface CheckRowProps {
  label: string;
  result: CheckResult;
  detail?: string;
  /** Override the result sentence for localization. It must say what the state means. */
  formatResult?: (result: CheckResult) => string;
  /** An app-owned link or button for details. Never makes the whole row interactive. */
  action?: ReactNode;
  className?: string;
}

export interface ChecklistProps {
  /** The accessible list name, e.g. "Checkout readiness". */
  label: string;
  children?: ReactNode;
  className?: string;
  testID?: string;
}

const tones:Record<CheckResult["kind"],StatusDotTone> = {
  pass:"success",fail:"danger",info:"info",pending:"neutral",unavailable:"neutral",
};
function resultText(result:CheckResult):string {
  switch (result.kind) {
    case "pass": return "Passing";
    case "fail": return result.count===undefined ? "Failing" : `Failing (${result.count})`;
    case "info": return result.count===undefined ? "Note" : `Note (${result.count})`;
    case "pending": return "Checking";
    case "unavailable": return `Unavailable: ${result.reason}`;
  }
}

/** A result row for read-only checks, not an editable checkbox. */
export function CheckRow({label,result,detail,formatResult,action,className}:CheckRowProps) {
  return <View {...{className:joinClasses("min-h-11 gap-2 px-3 py-2.5",className)}}>
    <View {...{className:"flex-row items-start gap-3"}}>
      <View {...{className:"mt-1.5"}}><StatusDot tone={tones[result.kind]}/></View>
      <View {...{className:"min-w-0 flex-1 gap-0.5"}}>
        <Text {...{className:"text-base font-medium text-text"}}>{label}</Text>
        {detail?<Text {...{className:"text-sm text-text-muted"}}>{detail}</Text>:null}
        <Text {...{className:"text-sm text-text"}}>{formatResult?formatResult(result):resultText(result)}</Text>
        {action}
      </View>
    </View>
  </View>;
}

/** A named list of app-owned check results. Use CheckRow for each child. */
export function Checklist({label,children,className,testID}:ChecklistProps) {
  return <List aria-label={label} className={className} testID={testID}>{children}</List>;
}
