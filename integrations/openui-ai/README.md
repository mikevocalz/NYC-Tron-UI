# OpenUI AI SDK server adapter

Private, opt-in spatial preview. `@nyc-tron/openui-ai/server` connects Vercel AI SDK 7.1.23 to the existing OpenUI spatial session protocol, without importing React, Viro, or a native audio engine. Do not import this server subpath in Expo or a browser.

## Run an authorized turn

The app owns its server-side model/gateway credentials, identity checks, conversation history, rate and budget limits, asset catalog, panel state, and tool permissions. Choose a compatible Gemini model through an AI SDK provider or Vercel AI Gateway in the server configuration; no model ID or credentials are hardcoded here.

For example, in an authenticated route:

```ts
import { createSpatialTurnResponse } from "@nyc-tron/openui-ai/server";
import { gateway } from "ai";

// Application-provided authorization and data functions in this example:
export async function POST(request: Request) {
  const user = await requireUser(request);
  const input = await parseAndLimitTurnRequest(request);
  const session = await requireOwnedSpatialSession(user, input.sessionId);
  const authorized = await getAuthorizedSpatialContext(user, session, input);
  // Validate a fresh turnId for this session. Build messages from trusted
  // session state and user text; treat supplied selection as a hint only.
  return createSpatialTurnResponse({
    turnId: authorized.turnId,
    model: gateway(serverConfiguredModelId),
    messages: authorized.messages,
    allowedAssetIds: authorized.catalogIds,
    allowedActionIds: authorized.actionIds,
    allowedTargetPanelIds: authorized.visiblePanelIds,
    readOnlyTools: authorized.readOnlyTools,
    signal: request.signal,
  });
}
```

All authorization/data/model values above are app-owned; these functions are not exported by the adapter. Never relay arbitrary client-provided allowed IDs, model IDs, credentials, tool definitions, or claimed panel visibility. Authenticate the request, bind it to a server session, and derive available IDs and selected panel context from validated state owned by that user. If clients send selection hints, confirm ownership, visibility and permission before attaching any context to model messages. Apply the same authorization on each tool execution, not merely when constructing the tool set.

`createSpatialTurnResponse` returns an NDJSON `Response` with a newline-terminated event per chunk, no-store headers, pull-based backpressure, and cancellation that aborts the provider. It is suitable for the spatial runtime's `readSpatialNDJSON` decoder. For other transports, iterate `streamSpatialTurn(options)` directly and forward its existing `SpatialStreamEvent` values unchanged. Each turn has a single sequence, beginning with `turn.start` followed by numbered deltas and one terminal event.

## Dialogue and panels

The model's normal text is sent as `dialogue.delta` for the app's dialogue display or speech pipeline. The dedicated optional final `emitSpatialUI` tool proposes a single OpenUI Lang program. It has no `execute` function and never causes scene mutation. Its JSON string argument is incrementally decoded and released at complete line boundaries as `ui.delta`. Provider-dependent tool argument streaming is supported; if a provider emits a complete tool call rather than deltas, the validated program is emitted once.

The final tool argument must match the incremental decoded argument exactly and pass the existing strict spatial parser. Every materialized asset and action ID must belong to the server allowlist. Only a successful terminal event makes the program complete; invalid, incomplete, oversized, repeated or cancelled input terminates without usable interactive content. Native action tuple authorization, press handling and asset resolution remain the responsibility of the host's existing Viro renderer.

The optional `readOnlyTools` map accepts up to sixteen ordinary AI SDK function tools with a host-supplied `execute` function. No provider/dynamic tools, input hooks, reserved tool names, or model tool definitions are accepted. The adapter bounds execution to four model steps and sixteen total read calls per turn (duplicate execution IDs are rejected), with a 60-second deadline, 8,192 output tokens per model step, an 8,192-character dialogue cap and the spatial schema's program limits. The app must ensure these tools only read authorized data and honor their execution abort signal. No tool calls may modify the app, navigate, grant permissions or execute scene actions. Provider errors are represented by a terminal error event without forwarding raw error details.

This adapter is for text plus structured spatial UI, not a live audio WebSocket, voice synthesis engine, avatar rig or native tracking device. Those are separate host integrations. Current qualification uses the actual AI SDK with its mock language models and the production NDJSON/session decoder; no live model credential or billable API call is used. A provider-specific authenticated integration test is still required before production use.

## Development and pack

Build the adjacent `@nyc-tron/openui-spatial` preview first. Then here:

```sh
corepack pnpm --ignore-workspace install --frozen-lockfile --ignore-scripts
corepack pnpm --ignore-workspace typecheck
corepack pnpm --ignore-workspace test
corepack pnpm --ignore-workspace build
corepack pnpm --ignore-workspace pack
```

Install matching local preview archives in the server app, not the public npm registry. No existing release package depends on this preview.
