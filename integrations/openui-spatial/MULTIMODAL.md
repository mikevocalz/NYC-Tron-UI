# Spatial conversation — Expo 59

The opt-in source previews implement the reusable session, provider and
rendering layers. They are not a replacement for the app's AI backend, avatar
rig, credential issuance, asset catalog or hardware acceptance.

| Layer | Import |
| --- | --- |
| Validated UI grammar | `@nyc-tron/openui-spatial/schema` |
| Session and store reducer | `@nyc-tron/openui-spatial/session` |
| Typed conversation, selection, commands, NDJSON | `@nyc-tron/openui-spatial/runtime` |
| Duplex conversation callbacks | `@nyc-tron/openui-spatial/live-runtime` |
| AI SDK server (including Gemini model choice) | `@nyc-tron/openui-ai/server` |
| Gemini Live audio, transcription, read-only context and visual tool | `@nyc-tron/openui-live/gemini` |
| Native input, panels and scene objects | `@nyc-tron/openui-viro/StreamingResponse` |
| Native microphone, spatial PCM output and avatar envelope | `@nyc-tron/openui-voice/native` |

Use the typed AI SDK path or Gemini Live duplex path per active conversation,
not both on the same active turn. Both use the same app-owned spatial session
and native scene. The AI SDK streams partial visual tool arguments when the
provider exposes them. Gemini Live receives complete tool arguments and emits
validated statement deltas while its native audio stream runs independently;
it does not fake token-level streaming.

## Typed conversation

The [server adapter](../openui-ai/README.md) describes the authenticated route.
The following client uses an existing host store (for example a Zustand
store) and the app's own authenticated API client:

```ts
import { createSpatialRuntime, readSpatialNDJSON } from "@nyc-tron/openui-spatial/runtime";

const runtime = createSpatialRuntime({
  store: {
    getState: () => spatialStore.getState().session,
    update: fn => spatialStore.setState(s => ({ session: fn(s.session) })),
  },
  transport: async function* (request, signal) {
    const response = await authenticatedFetch("/api/spatial/turn", {
      method: "POST", body: JSON.stringify(request),
      headers: { "Content-Type": "application/json" }, signal,
    });
    if (!response.ok || !response.body) throw new Error("Spatial request failed");
    yield* readSpatialNDJSON(response.body, signal);
  },
  authorizeCommand: proposal => hostCanApplyConfirmedCommand(proposal),
  executeCommand: proposal => applyHostGeometry(proposal),
});
await runtime.submit(hostNewTurnId(), "Show me the pilot's profile", "text");
```

The server validates user identity, ownership, fresh turn ID, selection
and catalog IDs; never treat the incoming context as authority. Optional
read-only tools have their own permission checks. The runtime accepts only
ordered bounded events and invalidates aborted or failed turns.

## Live voice

Install the [Google Live preview](../openui-live/README.md) and
[native voice preview](../openui-voice/README.md) using the app's Expo 59
development build. Use a server-owned Google client or constrained
ephemeral credentials where the provider supports the client path. Never
bundle a long-lived provider key in the Expo app. Keep the microphone off
until explicitly enabled.

```ts
import { createSpatialLiveRuntime } from "@nyc-tron/openui-spatial/live-runtime";
import { connectGeminiSpatialLive } from "@nyc-tron/openui-live/gemini";
import { createNativeSpatialMic, createNativeSpatialVoice } from "@nyc-tron/openui-voice/native";

const voice = createNativeSpatialVoice({
  context: appAudioContext, sourcePosition: trackedAvatarPosition,
  listener: trackedListenerPose, onError: handleAudioFailure,
  onAvatarFrame: frame => rig.setSpeechEnvelope(frame.jawOpen, frame.speaking),
});
const bridge = createSpatialLiveRuntime({
  store, audio: voice, onError: handleProtocolFailure,
  authorizeCommand: hostCanApplyConfirmedCommand,
  executeCommand: applyHostGeometry,
});
const live = await connectGeminiSpatialLive({
  client: configuredGeminiClient, model: serverAuthorizedLiveModel,
  nextTurnId: hostNewTurnId,
  allowedAssetIds: hostApprovedAssetIds, allowedActionIds: hostApprovedActionIds,
  getAllowedTargetPanelIds: bridge.getAllowedTargetPanelIds,
  getPanelContext: bridge.getPanelContext,
  onEvent: bridge.onEvent, onOutputAudio: bridge.onOutputAudio,
  onOutputStop: bridge.onOutputStop,
  onInputTranscription: showUserTranscript,
  onOutputTranscription: showAssistantTranscript,
});
const mic = createNativeSpatialMic({ onAudio: pcm => live.sendAudio(pcm), onError: handleAudioFailure });
// Explicit mic enable (automatic provider VAD):
await mic.start();
// Genuine user speech onset: live.startAudio() to flush old queued speech.
// Actual input audio triggers provider-side automatic VAD interruption.
// End mic: await mic.stop(); live.endAudio();
// On close: await mic.dispose(); live.close(); bridge.dispose(); voice.dispose();
```

All named app functions, configured clients, tracked poses, store, rig and
catalog values are host-provided. On protocol/audio failure close the
provider, dispose capture and playback, and require an authorized fresh
reconnection. The native voice package drives an amplitude-based jaw
envelope from actual playback; the app maps this to its rig or integrates
its own phoneme/viseme/face/hand animation pipeline. A full avatar model
or phoneme solver is not included.

## Scene and follow-up

Render each retained, streaming or completed turn inside the existing
Viro scene, keyed by its turn ID. Do not remount the scene for each delta.

```tsx
<ViroSpatialResponse key={turn.id} turnId={turn.id}
  response={turn.response} isStreaming={turn.phase === "streaming"}
  dismissedPanelIds={turn.dismissed} allowedActionIds={approvedActions}
  host={{
    ...host, allowedTargetPanelIds: turn.allowedTargetPanelIds,
    panelInputBackend: actualInputBackend,
    onPanelInput: event => bridge.input({
      ...event.target, kind: event.type,
      source: event.input === "gaze" || event.input === "hand" ? event.input : "unknown",
    }),
  }}
/>
```

On actual hand/controller selection the session tracks the selected panel.
Eye-gaze is a focus signal, not a click: only an explicit user-confirmed
focus selection calls `bridge.selectFocused()`. The Gemini Live model may
call the read-only `getSpatialContext` tool to resolve “this” to selected
and visible panel IDs/titles; the tool never shares tracking coordinates or
executes a command. With the typed transport, selected context travels as
a request hint and must be verified by the server.

The app resolves real Viro anchors and assets, including standalone native
map/volume integrations. For hand joints use the actual navigator
`onHandUpdate` event. On tracking loss keep valid audio at its last position,
and follow the app's scene policy for unavailable anchors.

## Acceptance

CI verifies isolated frozen installs, actual provider SDK types, mocked
provider events, progressive UI, cancellation, authorization, native input
event normalization, audio queue ordering and package builds. Hardware
evidence remains separate: deploy an authorized app with a real model and
asset catalog, then test text and voice queries, overlap dialogue and UI,
select/follow up, interrupt, close/pin, drag/resize, microphone permission,
audio routes/echo, avatar envelope, source positioning, tracking loss,
native accessibility and sustained performance on the intended devices.
