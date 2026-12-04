import type {ReactNode} from "react";
import {FlatList, Platform, View, type StyleProp, type ViewStyle} from "react-native";
import {joinClasses} from "../styles.ts";

export interface VirtualListProps<Item> {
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
  testID?: string;
}

/**
 * A vertical, windowed list; rows can unmount outside the visible window.
 * Use a paginated list instead when the user must reach every row by Tab or
 * find text in rows that haven't mounted.
 */
export function VirtualList<Item>({items,getKey,renderItem,label,style,className,empty,extraData,testID}:VirtualListProps<Item>) {
  const web=Platform.OS==="web";
  return <FlatList
    data={items} keyExtractor={getKey} extraData={extraData} windowSize={5}
    role="list" aria-label={label} testID={testID}
    style={[{flexGrow:0,minHeight:0,minWidth:0},style]}
    {...{className:joinClasses("w-full",className)}}
    {...(web?{tabIndex:0}:{})}
    ListEmptyComponent={empty==null?undefined:<View role="listitem">{empty}</View>}
    renderItem={({item,index})=><View role="listitem"
      {...(web?{"aria-posinset":index+1,"aria-setsize":items.length}:{})}>
      {renderItem(item,index)}
    </View>}/>;
}
