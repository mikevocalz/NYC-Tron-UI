/*
 * Adapted from Universal Spatial Starter packages/ui/charts/StatCard.tsx
 * (809ead953b83fe5d89ea52f61dc1372b9c3a3061, MIT).
 * Copyright (c) 2026 Michael Allen; Copyright (c) 2025 Gursel Cakar.
 * NYC-Tron adaptation uses its own Card and semantic tokens; no neon preset or chart runtime.
 */
import type {ReactNode} from "react";
import {Text,View} from "react-native";
import {Card,type CardProps} from "../Card.tsx";
import {joinClasses} from "../styles.ts";

export type StatTrend="up"|"down"|"neutral";

export interface StatCardProps extends Omit<CardProps,"children"> {
  label:string;
  value:string|number;
  unit?:string;
  trend?:StatTrend;
  change?:string;
  changeLabel?:string;
  /** Localized spoken trend label. Overrides the default when a trend is supplied. */
  trendLabel?:string;
  /** Decorative icon. Meaningful status belongs in the metric label or change. */
  icon?:ReactNode;
  /** Optional chart supplied by the app, including its own accessible description. */
  sparkline?:ReactNode;
}

const trendPresentation={
  up:{symbol:"▲",label:"Increasing",className:"text-success"},
  down:{symbol:"▼",label:"Decreasing",className:"text-danger"},
  neutral:{symbol:"–",label:"Unchanged",className:"text-text-muted"},
} satisfies Record<StatTrend,{symbol:string;label:string;className:string}>;

export function StatCard({
  label,value,unit,trend,change,changeLabel,trendLabel,icon,sparkline,unstyled=false,className,...card
}:StatCardProps){
  const direction=trend===undefined?undefined:trendPresentation[trend];
  const detail=change!==undefined||changeLabel!==undefined;
  return (
    <Card {...card} unstyled={unstyled} className={joinClasses(!unstyled&&"gap-2",className)}>
      <View {...{className:"flex-row flex-wrap items-start justify-between gap-2"}}>
        <Text style={{flexShrink:1}} {...{className:!unstyled?"text-sm text-text-muted":undefined}}>{label}</Text>
        {icon!=null?<View accessible={false} aria-hidden importantForAccessibility="no-hide-descendants">{icon}</View>:null}
      </View>
      <Text {...{className:!unstyled?"text-3xl font-semibold text-text":undefined}}>
        {String(value)}
        {unit?<Text {...{className:!unstyled?"text-base font-normal text-text-muted":undefined}}>{` ${unit}`}</Text>:null}
      </Text>
      {detail?(
        <View {...{className:"flex-row flex-wrap items-baseline gap-2"}}>
          {change!==undefined?(
            <Text accessibilityLabel={direction?`${trendLabel??direction.label}: ${change}`:undefined}
              {...{className:!unstyled?joinClasses("text-sm font-semibold",direction?.className??"text-text-muted"):undefined}}>
              {direction?`${direction.symbol} ${change}`:change}
            </Text>
          ):null}
          {changeLabel!==undefined?<Text {...{className:!unstyled?"text-sm text-text-muted":undefined}}>{changeLabel}</Text>:null}
        </View>
      ):null}
      {sparkline}
    </Card>
  );
}
