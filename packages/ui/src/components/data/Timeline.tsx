// packages/ui/src/components/data/Timeline.tsx
import type {ReactNode} from "react";
import {Text,View} from "react-native";
import {List} from "../List.tsx";
import {Timestamp,type TimestampProps} from "../content/Timestamp.tsx";
import {StatusDot,type StatusDotTone} from "../feedback/StatusDot.tsx";

export interface TimelineEntry {
  /** Stable ID from the activity source. */
  id:string;
  title:string;
  at:Date|number;
  description?:string;
  /** Cosmetic only. Include meaningful status in the title or description. */
  tone?:StatusDotTone;
  /** A caller-owned detail link or action. */
  action?:ReactNode;
}

export interface TimelineProps {
  label:string;
  /** App-authored display order. No reordering on timezone changes. */
  entries:readonly TimelineEntry[];
  timestamp?:Pick<TimestampProps,"format"|"now"|"locale"|"timeZone"|"dateStyle">;
  empty?:ReactNode;
  className?:string;
  testID?:string;
}

/** A read-only list of dated events. Large histories should use paging or VirtualList. */
export function Timeline({label,entries,timestamp,empty,className,testID}:TimelineProps) {
  return <List aria-label={label} className={className} testID={testID}>
    {entries.length===0&&empty!=null?<View>{empty}</View>:null}
    {entries.map(event=><View key={event.id} {...{className:"flex-row items-start gap-3 px-3 py-2.5"}}>
      <View {...{className:"mt-1.5"}}><StatusDot tone={event.tone}/></View>
      <View {...{className:"min-w-0 flex-1 gap-0.5"}}>
        <Text {...{className:"text-base font-medium text-text"}}>{event.title}</Text>
        <Timestamp {...timestamp} at={event.at}/>
        {event.description?<Text {...{className:"text-sm text-text-muted"}}>{event.description}</Text>:null}
        {event.action}
      </View>
    </View>)}
  </List>;
}
