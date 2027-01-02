# Gemini Live spatial transport

`@nyc-tron/openui-live/gemini` connects a host-configured Google Gen AI Live
client to OpenUI spatial session events, realtime audio and transcription. It
is a private, opt-in transport preview, not a credential broker, recorder or
audio renderer.

The adapter uses the actual `@google/genai` 3.12.0 SDK's BidiGenerateContent
WebSocket contract (`client.live.connect`, `session.sendRealtimeInput`,
`session.sendToolResponse`, and `session.close`). The app chooses a currently
supported **conversational audio + function-calling** BidiGenerateContent model.
This is not the newer Live Interactions API or its duplex WebRTC mode.

## Host integration

Use a backend-held authorized SDK client and relay events/PCM over your app's
authenticated transport. For a direct client connection, mint a constrained,
short-lived ephemeral token on the authenticated backend. Never embed a
long-lived API key in an Expo bundle. The adapter accepts the configured
client; it has no runtime import of Google's SDK and does not choose a platform
entry point or instantiate a client. The direct React Native SDK/WebSocket
path is not yet independently qualified. The server relay avoids that
dependency on your Expo app.

```ts
import type { GoogleGenAI } from "@google/genai";
import { connectGeminiSpatialLive } from "@nyc-tron/openui-live/gemini";
import { createSpatialSession } from "@nyc-tron/openui-spatial/session";
import { createSpatialLiveRuntime } from "@nyc-tron/openui-spatial/live-runtime";

async function openConnection(client: GoogleGenAI, model: string, host: AppHost) {
  const runtime = createSpatialLiveRuntime({
    store: host.spatialStore, // synchronous getState/update; initialized with createSpatialSession()
    audio: host.audio,        // begin/enqueue/stop; feeds RN Audio API and avatar driver
    onError: error => host.abortConnection(error),
  });
  host.bindSpatialInput(runtime.input, runtime.selectFocused);
  return connectGeminiSpatialLive({
    client,
    model, // host-configured model ID, not a hardcoded preview name
    systemInstruction: "You are the voice guide for the current experience.",
    allowedAssetIds: host.approvedAssetIds(),
    allowedActionIds: host.approvedActionIds(),
    nextTurnId: host.newSpatialTurnId,
    getAllowedTargetPanelIds: runtime.getAllowedTargetPanelIds,
    getPanelContext: runtime.getPanelContext,
    onEvent: runtime.onEvent,
    onOutputAudio: runtime.onOutputAudio,
    onOutputStop: runtime.onOutputStop,
    onInputTranscription: transcript => host.transcript.input(transcript),
    onOutputTranscription: transcript => host.transcript.output(transcript),
    onConnectionEnd: reason => { runtime.dispose(); host.connectionEnded(reason); },
    onGoAway: () => host.offerReconnect(),
  });
}
```

`AppHost` represents your app's existing store and audio/transport bridge.
Initialize its session with `createSpatialSession()`. An Expo app relays
ordered events into its app-owned Zustand store and renders them with the
existing Viro adapter. The app must own user permission, microphone capture,
echo cancellation, resampling, actual 3D asset resolution, action authorization,
playback queue and audio-driven avatar animation.

Exported `createGeminiSpatialLiveConfig()` builds exactly the same model
configuration for an authorized backend's ephemeral-token constraints. Both
ends should use the same authenticated, per-user catalog and configuration;
do not treat arbitrary client-supplied catalog IDs as authorized. The SDK
model and tool configuration must support the selected model; the host
maintains its model availability and token issuance.

## Audio, turn lifecycle and tool transport

- `sendAudio(base64)`: signed little-endian PCM16, mono, 16 kHz (resample at
  the host if needed), at most two seconds per message. Output frames are
  signed little-endian PCM16 mono, 24 kHz, tagged with the active spatial
  turn ID. Valid provider audio up to ten seconds is split into frames of at
  most two seconds with unchanged PCM sample order. Non-PCM, malformed and
  larger payloads do not reach playback.
- Default automatic VAD: send mic frames continuously while the user has
  granted access, and `endAudio()` when stopping the mic. If the host detects
  genuine speech onset, call `startAudio()`/ `interrupt()` to flush any queued
  model audio immediately. Actual speech frames trigger provider-side
  interruption.
- Manual VAD mode: set `manualVad: true`; send `startAudio()` before audio and
  `endAudio()` at the actual activity end. Audio outside activity is rejected.
  Use host echo cancellation to avoid self-interruption. Do not call
  `startAudio()` for every continuously captured frame.
- `sendText(text)` supports typed input or host-authored follow-up context.
  Current selection should be sourced from the session's visible panel context,
  not invented from a generated tool call.
- Only two explicit tools are accepted: `getSpatialContext` (read-only) and
  `emitSpatialUI` (visual proposal). `getSpatialContext` returns no more than
  64 currently host-visible panel ID/title tuples and the selected tuple if
  present. Gaze/hand/controller selection is app-owned and the tool does not
  accept a pose or run a command. It allows deictic spoken follow-ups without
  generating a separate user message on gaze changes. Titles are contextual
  data, not instructions. If no context callback is installed, the result is
  empty.
- `emitSpatialUI` proposes one
  **complete** OpenUI Lang program per turn. The adapter parses the completed
  program, checks asset/action allowlists, and emits ordered `ui.delta` events
  for its statements. Gemini Live does **not** stream individual argument
  tokens on this API. There is no artificial timing or claim of provider-token
  streaming; Vercel AI SDK's text/tool stream is the separate path for that.
- UI tool responses contain only acceptance or a generic rejection; context
  responses contain bounded read-only data. Duplicate call IDs do not render
  twice, there are at most 16 distinct calls in a turn, and other tools never
  execute. Actions stay
  disabled until `turn.finish` and still require a deliberate user press,
  host authorization (including the actual source/target/operation tuple), and
  the renderer's approved asset mapping.
- The same socket carries audio and the dedicated visual function proposal.
  Dialogue uses the provider output transcription; its ordering is independent
  of model audio/tools. Transcripts without a known active turn are delivered
  with `turnId: null`, not used to create a phantom turn. Transcripts are
  estimates, not authenticated user commands or exact word timestamps.
- `turnComplete` completes the turn; `generationComplete` alone does not.
  Successful turns allow queued output to finish. Interruption revokes pending
  UI, stops output and ignores stale frames until the provider's turn boundary.
  `cancel()` terminates the connection; a local barge-in is not a standalone
  remote cancellation RPC. Closing and cancelled/failed connections discard
  outstanding UI/audio. The host must use new turn IDs across reconnects.
- The SDK setup promise may remain pending during abort. The adapter cancels
  locally immediately and closes any session returned later. It does not
  automatically reconnect, replay user audio, resume old tool calls or promise
  provider-side billing cancellation. A `goAway` closes the old session and
  notifies the host to arrange a fresh authorized connection.

## Source preview qualification

The program and session use the renderer-independent OpenUI spatial package.
Run after building that adjacent package:

```sh
corepack pnpm --ignore-workspace install --frozen-lockfile --ignore-scripts
corepack pnpm --ignore-workspace typecheck
corepack pnpm --ignore-workspace build
corepack pnpm --ignore-workspace test
corepack pnpm --ignore-workspace pack
```

The tests exercise the 3.12.0 SDK-shaped callback/session interface using
synthetic PCM bytes and a deterministic provider mock, including the real
shared spatial runtime's gaze selection, read-only follow-up and interruption; they do not make a
billable API request. No real provider session, RN microphone, physical headset,
audio playback, avatar articulation or latency has been demonstrated by these
checks.

Version-matched reference: [Google Gen AI SDK](https://github.com/googleapis/js-genai),
[Live capabilities](https://ai.google.dev/gemini-api/docs/live-guide),
[Live tool calling](https://ai.google.dev/gemini-api/docs/live-tools),
[ephemeral tokens](https://ai.google.dev/gemini-api/docs/ephemeral-tokens).
