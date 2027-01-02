import { AudioContext, AudioManager, AudioRecorder, type AudioBuffer } from "react-native-audio-api";
import { createOrderedPlayback } from "./playback.ts";
import { encodePcm16Mono, validListener, validPosition, voiceEnvelope, type ListenerPose, type Vec3, type AvatarVoiceFrame } from "./pcm.ts";

export interface SpatialVoiceOptions {
  /** Existing app-owned context: sharing it keeps listener and audio routing authoritative. */
  context: AudioContext;
  sourcePosition: Vec3;
  listener: ListenerPose;
  /** Host controls the AVAudioSession/audio focus and platform microphone permissions. */
  onError(error: unknown): void;
  onAvatarFrame?: (frame: AvatarVoiceFrame) => void;
  maxBufferedSeconds?: number;
}
/** Actual RN Audio API nodes: queue -> analyser -> 3D panner -> output.
 * Call updatePose() with real tracked coordinates; lost tracking leaves last pose, not silence.
 */
export function createNativeSpatialVoice(options: SpatialVoiceOptions) {
  const { context, onError, onAvatarFrame } = options;
  if (!validPosition(options.sourcePosition) || !validListener(options.listener)) throw new Error("Valid host audio pose required");
  const panner = context.createPanner({ panningModel: "equalpower", distanceModel: "inverse", refDistance: 1, rolloffFactor: 0.7 });
  const analyser = context.createAnalyser();
  analyser.fftSize = 1024;
  analyser.connect(panner);
  panner.connect(context.destination);
  const samples = new Float32Array(1024);
  let jaw = 0;
  let disposed = false;
  function updatePose(position: Vec3, listener: ListenerPose) {
    if (disposed || !validPosition(position) || !validListener(listener)) return false;
    const l = context.listener;
    [panner.positionX.value, panner.positionY.value, panner.positionZ.value] = position;
    [l.positionX.value, l.positionY.value, l.positionZ.value] = listener.position;
    const f = Math.hypot(...listener.forward), u = Math.hypot(...listener.up);
    [l.forwardX.value, l.forwardY.value, l.forwardZ.value] = listener.forward.map(n => n / f);
    [l.upX.value, l.upY.value, l.upZ.value] = listener.up.map(n => n / u);
    return true;
  }
  updatePose(options.sourcePosition, options.listener);
  const playback = createOrderedPlayback<AudioBuffer>({
    decode: frame => context.decodePCMInBase64(frame.pcmBase64, frame.sampleRate, frame.channels),
    create(onEnded) {
      const queue = context.createBufferQueueSource();
      queue.onbufferended = event => onEnded(event.bufferId);
      queue.connect(analyser);
      let started = false;
      return {
        enqueue: buffer => queue.enqueueBuffer(buffer),
        start() { queue.start(); started = true; },
        stop() {
          queue.onbufferended = null;
          try { queue.clearBuffers(); if (started) queue.stop(); }
          finally { queue.disconnect(); }
        },
      };
    },
  }, onError, options.maxBufferedSeconds);
  const neutral = () => { jaw = 0; onAvatarFrame?.({ speaking: false, rms: 0, jawOpen: 0 }); };
  return {
    begin(turnId: string) {
      const begun = playback.begin(turnId);
      if (begun) neutral();
      return begun;
    },
    enqueue: playback.enqueue,
    /** Stop only matching turn (or all when no turn is supplied). */
    stop(turnId?: string | null) {
      if (turnId != null && playback.turnId !== turnId) return;
      playback.stop(turnId);
      neutral();
    },
    updatePose,
    /** Host calls on its avatar/render clock, independent of network chunk arrival. */
    sampleAvatar(): AvatarVoiceFrame {
      if (!disposed && playback.turnId && playback.bufferedSeconds > 0) analyser.getFloatTimeDomainData(samples);
      else samples.fill(0);
      const result = voiceEnvelope(samples, jaw);
      jaw = result.jawOpen;
      onAvatarFrame?.(result);
      return result;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      playback.dispose();
      neutral();
      analyser.disconnect();
      panner.disconnect();
      // The host owns context closure and system audio session.
    },
  };
}

export interface NativeMicOptions {
  /** Gemini Live accepts 16 kHz mono PCM16. Caller supplies the active session's transport. */
  onAudio(pcmBase64: string): void;
  onError(error: unknown): void;
}
/** Full duplex microphone capture. No recording file or automatic upload is created.
 * Call start() only in response to the host's explicit user mic action.
 */
export function createNativeSpatialMic(options: NativeMicOptions) {
  let recorder: AudioRecorder | null = null;
  let epoch = 0;
  let disposed = false;
  let starting: Promise<boolean> | null = null;
  let stopping: Promise<void> | null = null;
  function detach(old: AudioRecorder) {
    old.clearOnAudioReady();
    old.clearOnError();
  }
  async function release(old: AudioRecorder) {
    detach(old);
    if (old.isRecording() || old.isPaused()) {
      const result = await old.stop();
      if (result.status !== "success") throw new Error(result.message);
    }
  }
  function stop(): Promise<void> {
    epoch++;
    if (stopping) return stopping;
    const old = recorder;
    recorder = null;
    if (old) detach(old);
    const pending = starting;
    stopping = (async () => {
      try { await pending; if (old) await release(old); }
      catch (error) { options.onError(error); }
    })().finally(() => { stopping = null; });
    return stopping;
  }
  return {
    start(): Promise<boolean> {
      if (disposed || recorder || starting || stopping) return Promise.resolve(false);
      const token = ++epoch;
      starting = (async () => {
        let next: AudioRecorder | null = null;
        try {
          const permission = await AudioManager.requestRecordingPermissions();
          if (disposed || token !== epoch || permission !== "Granted") return false;
          next = new AudioRecorder({ androidInputPreset: "voiceCommunication", iosVoiceProcessing: true });
          recorder = next;
          const fail = (error: unknown) => {
            if (recorder === next) { void stop(); options.onError(error); }
          };
          next.onError(event => fail(new Error(event.message)));
          const ready = next.onAudioReady({ sampleRate: 16000, bufferLength: 320, channelCount: 1 }, ({ buffer, numFrames }) => {
            if (recorder !== next || token !== epoch) return;
            try {
              if (buffer.sampleRate !== 16000 || buffer.numberOfChannels !== 1) throw new Error("Microphone did not return 16 kHz mono PCM");
              options.onAudio(encodePcm16Mono(buffer.getChannelData(0), numFrames));
            } catch (error) { fail(error); }
          });
          if (ready.status !== "success") throw new Error(ready.message);
          const started = await next.start();
          if (started.status !== "success") throw new Error(started.message);
          return recorder === next && token === epoch;
        } catch (error) {
          if (next && recorder === next) {
            recorder = null;
            try { await release(next); } catch (cleanupError) { options.onError(cleanupError); }
          }
          if (token === epoch) options.onError(error);
          return false;
        }
      })().finally(() => { starting = null; });
      return starting;
    },
    stop,
    dispose() { disposed = true; return stop(); },
  };
}
