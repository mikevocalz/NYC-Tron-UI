import { AppRegistry, Text, Pressable } from "react-native";
import { create } from "zustand";
import { SpatialEntry } from "@nyc-tron/spatial/SpatialEntry";
import type { SpatialProvider, SpatialSession, SpatialSessionSnapshot } from "@nyc-tron/core/spatial-provider";

const mode = "immersive-vr";
const scenario = new URLSearchParams(location.search).get("case");
const state = create(() => ({ mounted: true, saved: 0 }));
const events: string[] = [];
const listeners = new Set<(snapshot: SpatialSessionSnapshot) => void>();
const snapshot: SpatialSessionSnapshot = { id: "demo", platform: "webxr", mode, state: "active" };
let resolveStart: () => void;
const pending = new Promise<void>(resolve => { resolveStart = resolve; });
const session: SpatialSession = {
  ...snapshot,
  snapshot: () => snapshot,
  subscribe(listener) {
    listeners.add(listener);
    if (scenario === "ended") listener({ ...snapshot, state: "ended", reason: "user" });
    return () => { listeners.delete(listener); };
  },
  async end() {
    if (scenario === "retry" && !events.includes("rejected")) {
      events.push("rejected");
      throw new Error("temporary failure");
    }
    events.push("end");
    for (const listener of listeners) listener({ ...snapshot, state: "ended" });
  },
};
const providers: SpatialProvider[] = [{
  platform: "webxr",
  async detect() { return { platform: "webxr", available: true, modes: [mode], details: {}, permissions: {} }; },
  async requestPermissions() { return {}; },
  async start() {
    events.push("start");
    if (scenario === "pending") await pending;
    if (scenario === "deny") return { kind: "fallback", reason: "start-failed" };
    return { kind: "started", session };
  },
}];
Object.assign(window, { finishStart: resolveStart!, inspectSession: () => ({ events, listeners: listeners.size }) });

function App() {
  const { mounted, saved } = state();
  if (!mounted) return <Text>Closed</Text>;
  return <SpatialEntry providers={providers} request={{ mode }} labels={{ enter: "Enter VR", exit: "Exit VR" }}
    onSessionChange={value => events.push(value?.state ?? "inline")} testID="spatial">
    <Pressable accessibilityRole="button" onPress={() => state.setState({saved: saved + 1})}><Text>Saved {saved}</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={() => state.setState({mounted: false})}><Text>Close screen</Text></Pressable>
  </SpatialEntry>;
}
AppRegistry.registerComponent("spatial-lifecycle", () => App);
AppRegistry.runApplication("spatial-lifecycle", {rootTag:document.getElementById("root")});
