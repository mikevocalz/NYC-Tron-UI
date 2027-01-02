# @nyc-tron/openui-spatial (0.1.0 preview)

The backend-safe spatial vocabulary and conversation reducer for NYC-Tron
OpenUI. This package uses the same OpenUI Lang 1.3.1 parser as the flat
`@nyc-tron/openui` preview. It imports neither React Native nor Viro. A server
and any renderer can share the schema without inheriting the other's native
dependencies. No release asset or npm publication exists.

## Server

Only expose catalog IDs the authenticated host has authorized. Resolve asset
metadata and actions in the app/server; do not give the model arbitrary URIs or
executable UI code.

```ts
import { createSpatialPrompt } from "@nyc-tron/openui-spatial/schema";

const instructions = createSpatialPrompt({
  allowedAssetIds: ["hero-portrait", "ship-model"],
  allowedActionIds: ["pin-profile"],
});
// Add instructions to the existing AI route and stream OpenUI Lang deltas.
```

Example response (the asset IDs below refer to host-provided assets):
```text
root = Root([profile])
profile = SpatialPanel("profile", "Ranger profile", "world", 1.2, 0.8, 2, [portrait, details])
portrait = Image("portrait", "hero-portrait", "Character portrait")
details = Text("description", "The requested character profile.")
```

Use stable panel IDs and leaf keys. Each panel has a proposed anchor
(`world`, `head`, `hand`, `app-window`), preferred width/height and distance
in meters; the scene host owns placement, availability and collision policy.
Components: Text, Metric, Badge, ActionButton, SpatialAction, Image,
ImageGallery, Model3D, Video, Chart, Map and Volume. The map and volume IDs
identify host-owned renderer assets rather than arbitrary scene code.
Completed programs must validate before generated actions can become active.

## Streaming and dialogue lifecycle

```ts
import {
  createSpatialSession, reduceSpatialStream, cancelSpatialTurn,
  selectSpatialPanel, visiblePanelContext,
} from "@nyc-tron/openui-spatial/session";

// Store this state in the app's existing Zustand store.
let session = createSpatialSession();
session = reduceSpatialStream(session, {type: "turn.start", turnId: "turn-one"});
session = reduceSpatialStream(session, {
  type: "dialogue.delta", turnId: "turn-one", sequence: 1, delta: "Here is the profile.",
});
session = reduceSpatialStream(session, {
  type: "ui.delta", turnId: "turn-one", sequence: 2, delta: 'root = Root([])',
});
session = reduceSpatialStream(session, {type: "turn.finish", turnId:"turn-one", sequence:3});
```

Normalize existing AI SDK, WebSocket or SSE events to the typed reducer at the
transport boundary. Use one monotonically increasing sequence per turn across
both dialogue and UI events; enqueue in reception order and flush batched
deltas in order. Text/audio can reach TTS independently from spatial panels.
No model SDK, microphone, speech synthesis or network connection is created
by this package. The host owns these services, authentication and persistence.

Each turn contains accumulated UI text, dialogue text, lifecycle and dismissed
and pinned panel IDs. Retain at most eight turns; before requesting another
turn, check `canStartSpatialTurn`. Pinning preserves a finished turn until the
user unpins (`setSpatialPanelPinned`) or closes the panel. Abort the transport
and call `cancelSpatialTurn` on local interruption; late events are ignored.
Persist only the completed messages under the application's policy.

The host calls `selectSpatialPanel` from actual gaze, hand or pointer
selection. `visiblePanelContext` can be included in a follow-up tool call.
`proposeSpatialCommand` resolves an explicit target or selected panel to a
move, resize, close or pin proposal. The host must authorize the exact turn,
panel, operation and user intent before executing the change. Apply close/pin
with `applySpatialCommand`; move/resize geometry remains in the scene store.
Dismissed IDs remain tombstones until eviction, so later chunks cannot reopen
them. Never execute generated actions merely because they appeared in a stream.

## Build and check

From this directory run:

```sh
corepack pnpm --ignore-workspace install --frozen-lockfile --ignore-scripts
corepack pnpm --ignore-workspace typecheck
corepack pnpm --ignore-workspace test
corepack pnpm --ignore-workspace pack
```

The preview is outside the 21-archive Tron 2.0 release inventory, along with its
[Viro renderer](../openui-viro/README.md). It is not a native headset acceptance
claim. The normal [Tron OpenUI renderer](../openui/README.md) still uses its
original flat component vocabulary and remains opt-in.

The spatial language preview accepts static declarations, component calls,
arrays, references, strings and decimal literals; comments, trailing commas,
scientific notation, raw multiline strings and duplicate or orphaned
declarations are rejected. A turn can accept a host-supplied
`allowedTargetPanelIds` at `turn.start`, restricted to existing visible panels.
Pass that same list to the Viro host; authorization still must check the
exact current source, target, operation and ID before a press is acted on.

## Multimodal session runtime

`@nyc-tron/openui-spatial/runtime` wraps the existing reducer with an
app-owned store and async transport. It validates transport events, bounds
memory, aborts prior requests, fails closed on a truncated turn and collects
explicit selection context. Use `readSpatialNDJSON` with your authenticated
HTTP response; event starts cannot expand host-authorized panel targets.
`createSpatialInteraction` handles focus (last focused panel), selection,
context and separately authorized commands. Native hover never triggers an
action. Explicit selection or explicit confirmation of the focused panel is
required for a deictic follow-up.

`@nyc-tron/openui-spatial/live-runtime` uses the same store for independent
duplex provider callbacks and playback. It rejects mismatched/reused turns,
stops cancelled speech, retains completed panels and allows speech from a
successful turn to drain. The audio sink and the app's provider connection
are host-owned; errors require close/reconnect rather than replay.

See [the multimodal integration guide](MULTIMODAL.md), the [AI SDK
adapter](../openui-ai/README.md), [Gemini Live](../openui-live/README.md) and
[native voice](../openui-voice/README.md). Keep secrets and session
authorization on your server; the model can propose UI, not execute
arbitrary code, access a raw tracking feed or mutate a scene.
