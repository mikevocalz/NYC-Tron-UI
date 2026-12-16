import { Platform, Text, View } from "react-native";
import { Button } from "../Button.tsx";
import { useLocalStore } from "../useLocalStore.ts";

export interface CopyButtonProps {
  value:string;
  label:string;
  /** Native hosts supply their installed clipboard adapter. False means unavailable. */
  writeText?:(value:string)=>void|boolean|Promise<void|boolean>;
  copiedLabel?:string;
  failedLabel?:string;
  className?:string;
  testID?:string;
}
type Result="idle"|"pending"|"copied"|"failed";

async function webWrite(value:string) {
  if(Platform.OS!=="web"||typeof navigator==="undefined"||!navigator.clipboard)return false;
  await navigator.clipboard.writeText(value);
  return true;
}

/** Copy a caller-owned value only after a press, and announce the actual outcome. */
export function CopyButton({value,label,writeText=webWrite,copiedLabel="Copied",failedLabel="Couldn't copy. Select the text and copy it.",className,testID}:CopyButtonProps){
  const [result,store]=useLocalStore<Result>(()=>"idle");
  const copy=async()=>{
    if(store.get()==="pending")return;
    store.set("pending");
    try{store.set(await writeText(value)===false?"failed":"copied");}
    catch{store.set("failed");}
  };
  return <View testID={testID} {...{className}}>
    <Button title={label} variant="ghost" size="sm" disabled={result==="pending"} onPress={()=>{void copy();}}/>
    <Text role="status" accessibilityLiveRegion="polite" {...{className:"text-sm text-text"}}>
      {result==="copied"?copiedLabel:result==="failed"?failedLabel:""}
    </Text>
  </View>;
}
