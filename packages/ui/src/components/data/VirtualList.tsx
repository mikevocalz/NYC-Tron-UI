import {useImperativeHandle, useMemo, useRef, type ReactNode, type Ref} from "react";
import {FlatList, Platform, View, type StyleProp, type ViewStyle} from "react-native";
import {joinClasses} from "../styles.ts";
import {fixedRowLayout, isListOffset} from "./virtual-list-model.ts";

export interface VirtualListHandle {
  /** Scroll without animation. Set fixedRowHeight to reach offsets outside the measured window. */
  scrollToOffset: (offset: number) => void;
}

export interface VirtualListProps<Item> {
  ref?: Ref<VirtualListHandle>;
  /** Immutable collection. Keep drafts, selection and expanded state outside rows. */
  items: readonly Item[];
  /** A stable record identifier, never an array position. */
  getKey: (item: Item) => string;
  renderItem: (item: Item, index: number) => ReactNode;
  /** Names the scrollable list, independently of its row content. */
  label: string;
  /** Supply a bounded height or flex container so scrolling stays inside the list. */
  style?: StyleProp<ViewStyle>;
  className?: string;
  empty?: ReactNode;
  /** Pass a new reference when row rendering depends on state outside items. */
  extraData?: unknown;
  /** Exact height of every row, in points. Omit this for variable-height rows. */
  fixedRowHeight?: number;
  testID?: string;
}

/**
 * A vertical, windowed list; rows can unmount outside the visible window.
 * Use a paginated list instead when the user must reach every row by Tab or
 * find text in rows that haven't mounted.
 */
export function VirtualList<Item>({items,getKey,renderItem,label,style,className,empty,extraData,fixedRowHeight,testID,ref}:VirtualListProps<Item>) {
  const web=Platform.OS==="web";
  const host=useRef<FlatList<Item>>(null);
  const getItemLayout=useMemo(()=>fixedRowLayout(fixedRowHeight),[fixedRowHeight]);
  useImperativeHandle(ref,()=>({
    scrollToOffset(offset){
      if(isListOffset(offset))host.current?.scrollToOffset({offset,animated:false});
    },
  }),[]);
  return <FlatList
    // The platform virtualizers prefer cached frames over getItemLayout.
    // A changed row geometry needs a new cache rather than stale offsets.
    key={fixedRowHeight??"measured"}
    ref={host} getItemLayout={getItemLayout}
    data={items} keyExtractor={getKey} extraData={extraData} windowSize={5}
    role="list" aria-label={label} testID={testID}
    style={[{flexGrow:0,minHeight:0,minWidth:0},style]}
    {...{className:joinClasses("w-full",web&&"focus-visible:outline-2 focus-visible:outline-focus",className)}}
    {...(web?{tabIndex:0}:{})}
    ListEmptyComponent={empty==null?undefined:<View role="listitem">{empty}</View>}
    renderItem={({item,index})=><View role="listitem"
      {...(web?{"aria-posinset":index+1,"aria-setsize":items.length}:{})}>
      {renderItem(item,index)}
    </View>}/>;
}
