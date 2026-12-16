// One product screen wrapped in SpatialEntry. `?xr=iwer` installs Meta's
// Immersive Web Emulation Runtime as a Quest 3 before React renders; without
// it the page uses whatever navigator.xr the browser has.
import { AppRegistry, Text, View } from "react-native";
import { create } from "zustand";
import { XRDevice, metaQuest3 } from "iwer";
import { Button } from "@nyc-tron/ui/components/Button";
import { SpatialEntry } from "../../src/SpatialEntry.tsx";
import { createWebXRProvider, type WebXRHost } from "../../src/webxr.ts";

declare global {
  interface Window { __xrDevice?: XRDevice; __frames: number; __lastPose: number[] | null; __events: string[] }
}
window.__frames = 0;
window.__lastPose = null;
window.__events = [];
const params = new URLSearchParams(location.search);
if (params.get("xr") === "iwer") {
  const device = new XRDevice(metaQuest3);
  // Chromium ships its own navigator.xr with no device behind it; replace it.
  device.installRuntime({ forceInstall: true });
  window.__xrDevice = device;
}
if (params.get("theme") === "dark") document.documentElement.dataset.theme = "dark";

// The app's renderer: a WebGL layer that clears each eye and records the
// viewer pose. A real app passes its Viro web or three.js renderer here.
const host: WebXRHost = {
  async attach(session) {
    const xrSession = session as unknown as XRSession;
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { xrCompatible: true }) as WebGL2RenderingContext | null;
    if (!gl) throw new Error("WebGL2 is unavailable");
    const layer = new XRWebGLLayer(xrSession, gl);
    await xrSession.updateRenderState({ baseLayer: layer });
    const space = await xrSession.requestReferenceSpace("local");
    let handle = 0;
    const onFrame: XRFrameRequestCallback = (_time, frame) => {
      const pose = frame.getViewerPose(space);
      window.__frames++;
      window.__lastPose = pose ? [pose.transform.position.x, pose.transform.position.y, pose.transform.position.z] : null;
      gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer);
      gl.clearColor(0.08, 0.1, 0.14, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      handle = xrSession.requestAnimationFrame(onFrame);
    };
    handle = xrSession.requestAnimationFrame(onFrame);
    return () => xrSession.cancelAnimationFrame(handle);
  },
};
const providers = [createWebXRProvider({ host })];
const request = { mode: "immersive-vr", optionalPermissions: ["hand-tracking"] } as const;

const useProduct = create<{ saved: number }>(() => ({ saved: 0 }));

function ProductScreen() {
  const saved = useProduct(s => s.saved);
  return (
    <View style={{ gap: 12, paddingBottom: 16 }}>
      <Text role="heading" aria-level={1} {...{ className: "text-text" }} style={{ fontSize: 22, fontWeight: "600" }}>Chair 42, walnut</Text>
      <Text {...{ className: "text-text-muted" }}>Inspect the model at full scale, or keep working on this screen.</Text>
      <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
        <Button title="Save to board" variant="secondary" testID="save" onPress={() => useProduct.setState(s => ({ saved: s.saved + 1 }))} />
        <Text testID="saved" {...{ className: "text-text" }}>{"Saved " + saved + " times"}</Text>
      </View>
    </View>
  );
}

function App() {
  return (
    <View {...{ className: "bg-surface-raised" }} style={{ flex: 1, padding: 24, maxWidth: 720 }}>
      <SpatialEntry testID="entry" providers={providers} request={request}
        labels={{ enter: "View in VR", exit: "Exit VR", unavailable: "No headset found. Everything on this screen still works." }}
        onSessionChange={s => window.__events.push(s ? s.state + (s.reason ? ":" + s.reason : "") : "inline")}>
        <ProductScreen />
      </SpatialEntry>
    </View>
  );
}
AppRegistry.registerComponent("spatial-entry", () => App);
AppRegistry.runApplication("spatial-entry", { rootTag: document.getElementById("root") });
