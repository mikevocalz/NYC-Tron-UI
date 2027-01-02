# @nyc-tron/openui-voice — native PCM voice preview

Optional Expo SDK 59 / React Native 0.89 adapter for the actual React Native
Audio API 1.0.3 native module. It is not a speech provider or a published
package. Use the app's established AudioContext, configured audio session and
microphone permission declarations. A development build containing the native
module is required; Expo Go is not a substitute.

- Capture 16 kHz mono signed PCM16 in small chunks with native microphone
  permission, Android voice-communication preset and iOS voice-processing I/O.
  No recordings are written to disk. The authorized host decides where to
  transmit them; stop capture on backgrounding, revoked permission or disconnect.
- Decode and play incoming PCM (including Gemini Live 24 kHz mono) through a
  native buffer queue, analyser and equal-power 3D panner. A single queue
  starts once per turn; late events and outstanding decodes cannot revive a
  stopped turn. Buffered speech is bounded; overflow fails closed.
- Update listener and source coordinates from actual app/Viro tracking in a
  common metre-scale coordinate system. Lost/invalid tracking leaves the last
  valid pose. Do not mute otherwise valid audio because tracking is lost.
- Call `sampleAvatar()` from the avatar/render clock, mapping the measured
  audio RMS/jaw-open envelope to the host rig. This provides speech-driven
  mouth motion, **not** phoneme-specific lips, tongue, expressions, or realistic
  gesture generation. Integrate the app's avatar/viseme engine for that.

```ts
import { createNativeSpatialMic, createNativeSpatialVoice } from "@nyc-tron/openui-voice/native";

const voice = createNativeSpatialVoice({
  context: appAudioContext,
  sourcePosition: avatarWorldPosition,
  listener: trackedListenerPose, // position, forward and up in the same coordinates
  onError: handleAudioFailure,
  onAvatarFrame: ({ jawOpen, speaking }) => avatarRig.setSpeechEnvelope(jawOpen, speaking),
});
const mic = createNativeSpatialMic({
  onAudio: pcm => live.sendAudio(pcm),
  onError: handleAudioFailure,
});
// In an explicit mic control, with live connection already established:
await mic.start();
// In the app's XR/animation loop:
// voice.updatePose(actualSourcePosition, actualListenerPose);
// voice.sampleAvatar();
// On end of capture, disconnect, unmount and app background:
// await mic.stop(); live.endAudio(); voice.stop();
// await mic.dispose(); voice.dispose(); live.close();
```

Use the `@nyc-tron/openui-spatial/live-runtime` bridge to connect provider
audio callbacks to `voice.begin`, `voice.enqueue` and `voice.stop`.
A provider's successful turn finish must not cut off queued speech. A
barge-in/cancel/close must flush it immediately. On overflow or native module
failure, stop the session rather than silently discarding speech.

The host owns AVAudioSession, audio focus, route changes, interruption recovery,
privacy prompts and AudioContext lifecycle. Configure simultaneous playback and
capture according to the real target. No HRTF/binaural headset equivalence is
claimed: the native module provides equal-power spatial panning and distance
attenuation. Native iOS/Android headset microphone, echo cancellation, output
routing, latency and avatar appearance still require device evidence. Desktop,
visionOS and web playback are not qualified by this native preview.

## Build

From this isolated directory:

```sh
corepack pnpm --ignore-workspace install --frozen-lockfile --ignore-scripts
corepack pnpm --ignore-workspace peers check
corepack pnpm --ignore-workspace typecheck
corepack pnpm --ignore-workspace test
corepack pnpm --ignore-workspace pack
```
