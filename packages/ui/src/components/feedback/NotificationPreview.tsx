import { Text, View } from "react-native";
import { joinClasses } from "../styles.ts";

export interface NotificationPreviewProps {
  appName:string;
  title:string;
  body:string;
  time:string;
  accessibilityLabel?:string;
  className?:string;
  testID?:string;
}

/** A static preview. It neither sends notifications nor behaves like a live toast. */
export function NotificationPreview({appName,title,body,time,accessibilityLabel,className,testID}:NotificationPreviewProps){
 return <View testID={testID} accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel??[appName,time,title,body].filter(Boolean).join(". ")}
   {...{className:joinClasses("w-full gap-1 rounded-control border border-border bg-surface-raised p-4",className)}}>
   <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
     <View {...{className:"flex-row flex-wrap justify-between gap-2 pb-2"}}>
       <Text {...{className:"text-sm text-text-muted"}}>{appName}</Text>
       <Text {...{className:"text-sm text-text-muted"}}>{time}</Text>
     </View>
     <Text {...{className:"text-base font-semibold text-text"}}>{title}</Text>
     <Text {...{className:"text-sm text-text"}}>{body}</Text>
   </View>
 </View>;
}
