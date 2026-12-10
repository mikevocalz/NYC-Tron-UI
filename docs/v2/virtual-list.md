# VirtualList scrolling

A large activity history often needs both a short rendered window and a way to jump to a known record. Before this change, VirtualList had no public scroll handle. Passing a distant offset to an experimental handle also stopped at the last measured row on web. Without row measurements, the installed React Native Web virtualizer cannot lay out the rest of the scroll extent.

Use `fixedRowHeight` if **every** row has the same measured height. The value is the whole row's height in logical points (CSS pixels on web), including any spacing inside the row. VirtualList can then calculate offsets for rows that have not mounted yet.

```tsx
import { useRef } from 'react';
import { Text } from 'react-native';
import { Button } from '@nyc-tron/ui/components/Button';
import { VirtualList, type VirtualListHandle } from '@nyc-tron/ui/components/data/VirtualList';

const rowHeight = 48;

function ActivityList({ records }: { records: readonly { id: string; title: string }[] }) {
  const list = useRef<VirtualListHandle>(null);
  return <>
    <Button title="Return to first record" onPress={() => list.current?.scrollToOffset(0)} />
    <VirtualList
      ref={list}
      testID="activity"
      label="Activity history"
      items={records}
      getKey={record => record.id}
      style={{ height: 320 }}
      fixedRowHeight={rowHeight}
      renderItem={record => <Text numberOfLines={1} style={{ height: rowHeight }}>{record.title}</Text>}
    />
  </>;
}
```

Use the handle after mounting and laying out the viewport. The call does not animate. Omit `fixedRowHeight` when rows can grow with text, expanded details, or narrower layouts. In that case the host measures rows as they mount, so it can clamp a jump beyond the measured window. If rows must all be searchable or reachable by Tab without scrolling, provide a paginated view instead.

Changing the fixed height or switching between fixed and measured rows remounts the viewport and starts at the first row. This clears old row measurements. Keep row state in the app if it must survive the switch.

## Interaction and scope

The scroll viewport owns `className`, `style`, `testID`, and the list name. On web it is a tab stop with a token-based focus outline and uses normal browser scrolling keys. Mounted rows identify their place in the full set. Keep drafts and selection outside the rows because cells can unmount while scrolling. This is a vertical list. It does not cover the Expo horizontal lazy collection exports.

The viewport and row heights are app-owned. The library adds no palette or row-size recipe. Use a short, visible name such as “Activity history.” Supply empty content when reaching an empty collection would otherwise be confusing.

- [React Native FlatList](https://reactnative.dev/docs/flatlist#getitemlayout) separates measured rows from fixed layout data. VirtualList uses that documented seam and leaves mounting to the platform list.
- [Material UI Data Grid virtualization](https://mui.com/x/react-data-grid/virtualization/) shows why a scroll window should stay bounded even after a jump. The browser fixture asserts a distant row and a small mounted set independently.
- [Apple LazyVStack](https://developer.apple.com/documentation/swiftui/lazyvstack) distinguishes a lazy group from its scrolling viewport. VirtualList keeps its bounded viewport explicit and does not claim control over arbitrary nested content.

Chromium exercises exact ref offsets, focus, Home and End, list semantics, and windowing in a 1,000-row fixture. A second mode alternates 24- and 72-point rows, then checks that switching to fixed rows clears old measurements before a distant jump. Source/model checks validate fixed geometry and rejected inputs. Simulator, hardware, screen-reader speech, and spatial mounts were not exercised.
