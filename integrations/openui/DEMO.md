# Streaming preview and acceptance plan

This preview tests the optional Tron/OpenUI integration without needing a model API, an account, or a cloud inference service. The fixture deliberately delivers OpenUI Lang in fragments. The upstream renderer receives the accumulated response on each update; the visual components are the Tron registry, not OpenUI's stock UI.

## Run in an existing Expo consumer

Install/build the integration using its local package instructions, and make sure the consumer already has `@nyc-tron/ui`, Uniwind, the Tron semantic theme and Zustand configured. Use its existing theme CSS and include the integration's emitted component files in the Tailwind `@source` paths. This screen can be placed in an existing Expo Router route or used as the app's `App.tsx`. It does not require replacing an existing chat controller.

```tsx
import { useEffect } from "react";
import { ScrollView, Text, View } from "react-native";
import { create } from "zustand";
import { Button } from "@nyc-tron/ui/components/Button";
import { tronLibrary } from "@nyc-tron/openui/library";
import { StreamingResponse } from "@nyc-tron/openui/StreamingResponse";

// Intentionally split statements and a quoted string, not just full cards.
const chunks = [
  'root = Root([heading, summary, detail, next])\n',
  'heading = Text("Your practice summary")\n',
  'summary = Card("This week", [result, progress])\n',
  'result = Metric("Lessons completed", "',
  '7")\n',
  'progress = Badge("On track", "success")\n',
  'detail = Text("Try one more lesson this week.")\n',
  'next = ActionButton("Review practice", "review-practice")\n',
] as const;

const allowedActionIds = ["review-practice"] as const;
const demoPrompt = tronLibrary.prompt({
  preamble: "Show a practice summary using only the registered components.",
  toolCalls: false,
  bindings: false,
  builtinFunctions: false,
  examples: [chunks.join("")],
});

interface PreviewState {
  response: string;
  cursor: number;
  isStreaming: boolean;
  actionStatus: string;
  start: () => void;
  stop: () => void;
  tick: () => void;
  review: (id: string) => void;
}

const usePreview = create<PreviewState>((set) => ({
  response: "",
  cursor: 0,
  isStreaming: false,
  actionStatus: "",
  start: () => set({ response: "", cursor: 0, isStreaming: true, actionStatus: "" }),
  stop: () => set({ isStreaming: false, response: "", cursor: 0, actionStatus: "" }),
  tick: () => set((s) => {
    if (!s.isStreaming) return s;
    const chunk = chunks[s.cursor];
    if (chunk === undefined) return { isStreaming: false };
    const cursor = s.cursor + 1;
    return { response: s.response + chunk, cursor, isStreaming: cursor < chunks.length };
  }),
  review: (id) => {
    if (id === "review-practice") set({ actionStatus: "Review requested (preview only)." });
  },
}));

export default function OpenUIPreview() {
  const { response, isStreaming, actionStatus, start, stop, tick, review } = usePreview();
  useEffect(() => {
    if (!isStreaming) return;
    const timer = setInterval(tick, 350);
    return () => clearInterval(timer);
  }, [isStreaming, tick]);

  // Fail early in the preview if the registered library cannot build its prompt.
  if (!demoPrompt) throw new Error("Missing OpenUI library prompt");

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
      <View {...{ className: "flex-row flex-wrap gap-2" }}>
        <Button title="Stream example" disabled={isStreaming} onPress={start} />
        <Button title="Cancel" variant="secondary" disabled={!isStreaming} onPress={stop} />
      </View>
      {response ? (
        <StreamingResponse
          response={response}
          isStreaming={isStreaming}
          allowedActionIds={allowedActionIds}
          onAction={review}
        />
      ) : null}
      {actionStatus ? (
        <Text {...{ className: "text-text" }} accessibilityLiveRegion="polite">
          {actionStatus}
        </Text>
      ) : null}
    </ScrollView>
  );
}
```

Run your host's usual Expo start command. Press **Stream example** and leave enough time for the incomplete metric statement to finish. The renderer should show available registered content as fragments arrive; no external tools or APIs are invoked. After the stream ends, pressing **Review practice** emits only its allowed identifier to the preview host. That host acknowledges the request locally and does not perform any real action. **Cancel** clears the fixture and prevents further appends.

In production, the host owns AI requests, message persistence, UTF-8 streaming/decoding, aborts, authorization and actions. Generate the model instructions from the same registered library/specification on the backend and append incoming text deltas to the response. Do not dispatch actions solely because the model returned an ID, do not execute arbitrary code, and do not enable tool access in the renderer by default. Treat prompting as guidance, not a security boundary.

## Acceptance checks

| Check | Pass condition |
| --- | --- |
| Progressive render | At multiple fragment boundaries the available components render; completing the split metric updates it without a blank screen or unrelated reset. |
| Final state | The same complete fixture yields identical registered content when received as one chunk or many. |
| Cancellation | Cancel while a statement is incomplete; no further fragments are appended and no action is dispatched. A fresh run starts clean. |
| Known action | An explicitly allowed ID is dispatched once per real user press, only after the stream completes. |
| Denied action | Change the fixture's ID to an unknown value or remove the allowlist; the action cannot dispatch. While streaming, even an allowed action cannot dispatch. |
| Malformed input | Supply an invalid program, unknown component, excessive props or unresolved reference; the host remains usable and shows appropriate failure/partial content rather than executing unregistered UI. |
| Theme and layout | Repeat on light/dark themes, a narrow phone, a foldable/tablet-sized pane, and wide web; text scales, contrast and spacing remain consistent with the host's Tron theme. |
| Accessibility | Keyboard focus and screen-reader navigation are predictable; disabled actions cannot activate; progressive updates do not force focus or repeatedly announce the whole response. |
| Dependency isolation | An ordinary Tron consumer without the optional integration has no OpenUI renderer dependency or UI changes. |
| Platform qualification | Build and exercise the actual Expo Android, iOS and web hosts; separately verify Windows, macOS, QNX and XR if targeted. Passing parser/unit tests does not qualify devices. |

## Evidence status

The upstream React Lang web development entry can auto-load its DevTools widget from a CDN. The native entry omits that bootstrap. Use only synthetic data in preview builds; do not treat this fixture as proof of a network-isolated renderer or a clinical/student-data privacy review. Audit production network behavior separately.

This file supplies a deterministic fixture and manual acceptance plan; it does not record simulator, device, browser or assistive-technology results. Native desktop, QNX and XR qualification remains unverified. Record exact host versions, commit, commands and real observations before updating platform support claims.
