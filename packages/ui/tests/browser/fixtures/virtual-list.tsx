import { useRef } from "react";
import { AppRegistry, Pressable, Text, View } from "react-native";
import { create } from "zustand";
import { VirtualList, type VirtualListHandle } from "@nyc-tron/ui/components/data/VirtualList";

const records = Array.from({ length: 1000 }, (_, index) => ({ id: String(index + 1) }));
const getKey = (record: { id: string }) => record.id;
const mixed = new URLSearchParams(location.search).has("mixed");
const useFixture = create<{ rowHeight?: number }>(() => ({ rowHeight: mixed ? undefined : 24 }));

function App() {
  const list = useRef<VirtualListHandle>(null);
  const rowHeight = useFixture(state => state.rowHeight);
  return <View style={{ width: 308, gap: 16 }}>
    <Pressable accessibilityRole="button" onPress={() => list.current?.scrollToOffset(mixed ? 1200 : 1800)}>
      <Text>Jump down the list</Text>
    </Pressable>
    <Pressable accessibilityRole="button" onPress={() => list.current?.scrollToOffset(0)}>
      <Text>Return to first row</Text>
    </Pressable>
    {mixed && <>
      <Pressable accessibilityRole="button" onPress={() => useFixture.setState({ rowHeight: 24 })}>
        <Text>Use fixed rows</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => useFixture.setState({ rowHeight: 48 })}>
        <Text>Use taller fixed rows</Text>
      </Pressable>
    </>}
    <VirtualList ref={list} label="Activity records" items={records} getKey={getKey}
      testID="activity" className="rounded-control" style={{ height: 160 }} fixedRowHeight={rowHeight}
      renderItem={(item, index) => <Text style={{ height: rowHeight ?? (index % 2 ? 72 : 24) }}>Record {item.id}</Text>} />
  </View>;
}

AppRegistry.registerComponent("virtual-list", () => App);
AppRegistry.runApplication("virtual-list", { rootTag: document.getElementById("root") });
