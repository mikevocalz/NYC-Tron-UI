// NitroUI-in-Expo probe (docs/v2/nitro-foundation.md, "Host decision").
// Each button loads one NitroUI 0.3.0 entry point inside this Expo/Fabric app
// and reports exactly what the shared Nitro runtime returns. Nothing here
// is shipped Tron code; the app records the integration gap on a device.
import { ScrollView, Text, View } from "react-native";
import { NitroModules } from "react-native-nitro-modules";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";
import { Button } from "@nyc-tron/ui/components/Button";
import { Card } from "@nyc-tron/ui/components/Card";
import "./global.css";

type ProbeId = "registry" | "viewController" | "runtimeGlobals";
const store = createStore<Record<ProbeId, string>>(() => ({ registry: "", viewController: "", runtimeGlobals: "" }));

function describe(error: unknown) {
  return error instanceof Error ? error.name + ": " + error.message : String(error);
}

const probes: { id: ProbeId; title: string; run: () => string }[] = [
  {
    id: "registry",
    title: "Look up renderer.ViewController",
    run: () => {
      const names = NitroModules.getAllHybridClassNames();
      const renderer = names.filter(name => name.startsWith("renderer."));
      return "hasHybridClass(renderer.ViewController) = " + NitroModules.hasHybridClass("renderer.ViewController")
        + "; renderer classes: " + (renderer.length ? renderer.join(", ") : "none") + " of " + names.length + " registered";
    },
  },
  {
    id: "viewController",
    title: "Construct ViewController",
    run: () => {
      const { ViewController } = require("nitro-ui-renderer/hybrids");
      const controller = new ViewController();
      return "Constructed: " + String(controller);
    },
  },
  {
    id: "runtimeGlobals",
    title: "Import nitro-ui-runtime",
    run: () => {
      require("nitro-ui-runtime");
      return "Imported";
    },
  },
];

function run(id: ProbeId, fn: () => string) {
  let result: string;
  try {
    result = "OK. " + fn();
  } catch (error) {
    result = "Failed. " + describe(error);
  }
  console.log("[nitroui-probe] " + id + ": " + result);
  store.setState({ [id]: result });
}

export default function App() {
  const results = useStore(store);
  return <ScrollView className="flex-1 bg-surface" contentContainerClassName="gap-4 p-5 pt-16">
    <Text accessibilityRole="header" className="text-2xl font-semibold text-text">NitroUI in Expo probe</Text>
    <Text testID="probe-nitro-version" className="text-text">Nitro runtime: {NitroModules.version}</Text>
    {probes.map(probe => <Card key={probe.id} className="gap-2">
      <Button testID={"probe-" + probe.id} title={probe.title} onPress={() => run(probe.id, probe.run)} />
      <View><Text testID={"probe-" + probe.id + "-result"} className="text-text">{results[probe.id] || "Not run"}</Text></View>
    </Card>)}
  </ScrollView>;
}
