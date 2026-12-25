import { Text, View } from "react-native";
import { Button } from "../Button.tsx";
import { joinClasses } from "../styles.ts";
import { Banner } from "./Banner.tsx";

/** Singular and plural names for what the store holds. */
export interface StorageNoun { one:string; other:string }

const PHOTOS:StorageNoun={one:"photo",other:"photos"};

function count(n:number){
  if(!Number.isInteger(n)||n<0)throw new RangeError("StorageStatus remaining must be a whole number of items, 0 or more");
  return n;
}

/**
 * Remaining capacity in plain words. Ten or more rounds down to a multiple
 * of ten after "About", so the estimate never promises space that isn't
 * there; under ten is exact. 0 reads "Storage full".
 */
export function remainingLabel(remaining:number,noun:StorageNoun=PHOTOS):string{
  const n=count(remaining);
  if(n===0)return "Storage full";
  if(n<10)return `${n} ${n===1?noun.one:noun.other} left`;
  return `About ${Math.floor(n/10)*10} ${noun.other} left`;
}

/**
 * Copy for the delete confirmation in Camera and Photos. Both apps write to
 * one store, so the body says the space is shared and where deleted items go.
 */
export function deletePromptCopy(selected:number,noun:StorageNoun=PHOTOS){
  const n=count(selected);
  if(n===0)throw new RangeError("deletePromptCopy needs at least one item");
  const what=n===1?`this ${noun.one}`:`${n} ${noun.other}`;
  return {
    title:`Delete ${what}?`,
    body:`Camera and Photos share the same storage. Deleted ${noun.other} go to Recently Deleted and are cleared first when space runs out.`,
    confirm:n===1?`Delete ${noun.one}`:`Delete ${noun.other}`,
    cancel:n===1?`Keep ${noun.one}`:`Keep ${noun.other}`,
  };
}

/** Props for {@linkcode StorageStatus}. */
export interface StorageStatusProps {
  /** Items that still fit, from the store. 0 shows the full state. */
  remaining:number;
  /** Opens the screen where the person deletes items. Shown in the full state. */
  onDeleteItems:()=>void;
  /**
   * Opens Recently Deleted. Pass it only while that folder holds something;
   * a store that clears trashed items before refusing has nothing to show there.
   */
  onOpenRecentlyDeleted?:()=>void;
  noun?:StorageNoun;
  className?:string;
  testID?:string;
}

/**
 * Remaining capacity under a shutter, and the full state when the store
 * refuses a capture. The count uses muted text and tabular figures; it
 * never turns red while there is room. Only the full state uses the danger
 * tone, with the recovery actions in the notice itself.
 */
export function StorageStatus({remaining,onDeleteItems,onOpenRecentlyDeleted,noun=PHOTOS,className,testID}:StorageStatusProps){
  if(count(remaining)>0){
    return <Text testID={testID} accessibilityLiveRegion="polite"
      {...{className:joinClasses("text-sm leading-5 text-text-muted tabular-nums",className)}}>
      {remainingLabel(remaining,noun)}
    </Text>;
  }
  return <Banner testID={testID} tone="danger" live="alert" className={className}
    title="Storage full"
    description={`Camera and Photos share this space. Delete ${noun.other} to take more.`}
    action={<View {...{className:"flex-row flex-wrap gap-2"}}>
      <Button title={`Delete ${noun.other}`} variant="primary" size="sm" onPress={onDeleteItems}/>
      {onOpenRecentlyDeleted&&<Button title="Recently Deleted" variant="secondary" size="sm" onPress={onOpenRecentlyDeleted}/>}
    </View>}/>;
}
