// Installed-tarball consumer for iOS and Android (tooling/v2/nitro/native-consumer.mjs).
// Exercises the packed Tron controls and reads the one linked Nitro runtime.
import "./global.css";
import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import { NitroModules } from "react-native-nitro-modules";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";
import { Button } from "@nyc-tron/ui/components/Button";
import { Card } from "@nyc-tron/ui/components/Card";
import { TabBar } from "@nyc-tron/ui/components/TabBar";
import { TextField } from "@nyc-tron/ui/components/TextField";
import { NativeNavigationRail } from "@nyc-tron/native-navigation/NativeNavigationRail";

type Section = "profile" | "runtime";
interface ConsumerState {
  section: Section;
  draft: string;
  saved: string;
  error: string;
}

const store = createStore<ConsumerState>(() => ({ section: "profile", draft: "", saved: "", error: "" }));
const sections: { id: Section; label: string; glyph: string }[] = [
  { id: "profile", label: "Profile", glyph: "P" },
  { id: "runtime", label: "Runtime", glyph: "R" },
];
const select = (section: Section) => store.setState({ section });

function save() {
  const name = store.getState().draft.trim();
  if (!name) store.setState({ error: "Enter a name." });
  else store.setState({ saved: name, error: "" });
}

function ProfilePanel() {
  const { draft, saved, error } = useStore(store);
  return <Card className="gap-3">
    <TextField id="consumer-name" testID="consumer-name" label="Display name" value={draft}
      autoCapitalize="words" returnKeyType="done" onSubmitEditing={save}
      errorText={error || undefined} onChangeText={text => store.setState({ draft: text })} />
    <Button testID="consumer-save" title="Save name" onPress={save} />
    <Text testID="consumer-saved" className="text-text">{saved ? "Saved: " + saved : "Nothing saved yet"}</Text>
  </Card>;
}

function RuntimePanel() {
  return <Card className="gap-2">
    <Text accessibilityRole="header" className="text-lg font-semibold text-text">Nitro runtime</Text>
    <Text testID="consumer-nitro-version" className="text-text">Native: {NitroModules.version}</Text>
    <Text testID="consumer-nitro-build" className="text-text">Build: {NitroModules.buildType}</Text>
  </Card>;
}

export default function App() {
  const section = useStore(store, state => state.section);
  const { height } = useWindowDimensions();
  return <View className="flex-1 flex-row bg-surface">
    <ScrollView testID="consumer-scroll" className="flex-1" contentContainerClassName="gap-4 p-5 pt-16">
      <Text accessibilityRole="header" className="text-2xl font-semibold text-text">Packed Tron consumer</Text>
      <TabBar aria-label="Sections" density="compact"
        tabs={sections.map(item => ({ key: item.id, label: item.label, active: item.id === section, onPress: () => select(item.id) }))} />
      {section === "profile" ? <ProfilePanel /> : <RuntimePanel />}
      {Array.from({ length: 6 }, (_, index) => <Card key={index} surface="sunken">
        <Text className="text-text">Row {index + 1} of the scroll test</Text>
      </Card>)}
      <Text testID="consumer-end" className="text-text-muted">End of list</Text>
    </ScrollView>
    <View style={{ width: 88, paddingTop: 48 }}>
      <NativeNavigationRail items={sections} selectedId={section} height={Math.min(height - 96, 320)}
        onSelectionChange={id => select(id as Section)} />
    </View>
  </View>;
}
