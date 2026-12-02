import { AppRegistry, Text, View } from "react-native";
import { create } from "zustand";
import { OptionPicker } from "@nyc-tron/ui/components/forms/OptionPicker";
import { StatusDot } from "@nyc-tron/ui/components/feedback/StatusDot";
import { SceneFrame } from "@nyc-tron/ui/components/layout/SceneFrame";

const useFixture = create<{ value?: string }>(() => ({}));
const options = [
  { value: "day", label: "Daylight", description: "Natural light", detail: "12 p.m." },
  { value: "night", label: "Night", disabled: true },
  { value: "overcast", label: "Overcast" },
];

function Fixture() {
  const value = useFixture(state => state.value);
  const query = new URLSearchParams(location.search);
  return <View style={{ width: "100%", maxWidth: 600, padding: 16, gap: 16 }}>
    <OptionPicker label="Lighting" options={options} value={value}
      layout={query.has("list") ? "list" : "cards"} hint="For the preview only."
      error={query.has("error") ? "Choose another light." : undefined} disabled={query.has("disabled")}
      onValueChange={next => useFixture.setState({ value: next })}/>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <StatusDot tone="success" label="Connected" testID="labeled-dot"/>
      <StatusDot tone="info" testID="decorative-dot"/>
      <Text>Audio enabled</Text>
    </View>
    <SceneFrame aspectRatio={4 / 3} testID="frame">
      <View style={{ width: 800, height: 700 }}><Text>Scene</Text></View>
    </SceneFrame>
  </View>;
}

const query = new URLSearchParams(location.search);
document.documentElement.dataset.theme = query.get("theme") ?? "light";
if (query.has("rtl")) document.documentElement.dir = "rtl";
AppRegistry.registerComponent("StarterComponents", () => Fixture);
AppRegistry.runApplication("StarterComponents", { rootTag: document.getElementById("root") });
