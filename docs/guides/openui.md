# Generative UI and spatial streaming

Stream validated OpenUI Lang responses through the flat Tron renderer or the native Viro scene adapter. The app keeps ownership of the AI endpoint, identity, speech, state and assets.

## Flat React Native

Use the source-only `@nyc-tron/openui` preview with matching Tron UI 2.x peers. The server calls `createTronPrompt` from `@nyc-tron/openui/schema`. The client passes accumulated response and streaming status to `@nyc-tron/openui/StreamingResponse`. Actions are allowlisted and must be authorized by the host.

- [Flat OpenUI preview](../../integrations/openui/README.md)
- [Deterministic streaming demo](../../integrations/openui/DEMO.md)

## Spatial scenes

Use `@nyc-tron/openui-spatial/schema` for the server vocabulary and parser, and `@nyc-tron/openui-spatial/session` for dialogue and UI stream lifecycle. Panels, images, galleries, models, videos, charts, maps, volumes and spatial actions use stable IDs. Models cannot supply arbitrary network URLs or executable UI code.

Mount `@nyc-tron/openui-viro/StreamingResponse` inside an existing Viro scene. The host resolves real anchors, authorized assets, maps and volume nodes. Keep the native scene and mounted panels stable as tokens arrive. Track cancellation, selected-panel context, dismissal, pinning and exact action authorization in the host.

- [Spatial schema and session](../../integrations/openui-spatial/README.md)
- [Viro native scene preview](../../integrations/openui-viro/README.md)

## Multimodal conversation runtime

The optional [multimodal integration guide](../../integrations/openui-spatial/MULTIMODAL.md) wires the same spatial session into typed and duplex conversation. The [AI SDK server](../../integrations/openui-ai/README.md) streams dialogue and validated visual tool arguments; [Gemini Live](../../integrations/openui-live/README.md) transports native audio, transcription, selected-panel context and validated UI proposals. The [native voice adapter](../../integrations/openui-voice/README.md) captures PCM, queues spatial audio through React Native Audio API and exposes a playback-driven jaw envelope. Viro reports actual native focus and selection; the host owns tracking, poses, avatar rig, authorization and credentials. This is a reusable source preview, not full phoneme animation or a device-qualified headset application.

## Availability

These independent previews are not published and not counted among the 21 Tron 2.0 release archives. The spatial renderer targets Expo SDK 59.0.7 / RN 0.89.1 / React 19.3.0 against the pinned SDK 59-compatible Viro 3.6.0 fork (not the registry Viro package). Do not override native peer ranges. Native render, headset performance and screen-reader acceptance require device-specific evidence.
