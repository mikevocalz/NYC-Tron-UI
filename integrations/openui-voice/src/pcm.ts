export interface PcmFrame {
  turnId: string;
  pcmBase64: string;
  sampleRate: number;
  channels: number;
}
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const id = /^[a-z][a-z0-9-]{0,63}$/;
export function encodePcm16Mono(samples: Float32Array, frames = samples.length): string {
  if (!Number.isSafeInteger(frames) || frames < 1 || frames > Math.min(samples.length, 96000)) throw new Error("Invalid PCM sample count");
  const bytes = new Uint8Array(frames * 2);
  for (let i = 0; i < frames; i++) {
    const value = Number.isFinite(samples[i]) ? Math.max(-1, Math.min(1, samples[i])) : 0;
    const n = Math.round(value * (value < 0 ? 32768 : 32767));
    bytes[i * 2] = n & 255;
    bytes[i * 2 + 1] = (n >> 8) & 255;
  }
  let result = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const x = bytes[i], y = bytes[i + 1] ?? 0, z = bytes[i + 2] ?? 0;
    result += alphabet[x >> 2] + alphabet[((x & 3) << 4) | (y >> 4)] +
      (i + 1 < bytes.length ? alphabet[((y & 15) << 2) | (z >> 6)] : "=") +
      (i + 2 < bytes.length ? alphabet[z & 63] : "=");
  }
  return result;
}
/** Strict PCM16 mono, bounded to two seconds per frame. */
export function pcmDuration(frame: PcmFrame): number {
  if (!id.test(frame.turnId) || frame.channels !== 1 ||
    !Number.isSafeInteger(frame.sampleRate) || frame.sampleRate < 8000 || frame.sampleRate > 48000 ||
    typeof frame.pcmBase64 !== "string" || !frame.pcmBase64.length || frame.pcmBase64.length > 256000 ||
    !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(frame.pcmBase64)) throw new Error("Invalid PCM frame");
  const padding = frame.pcmBase64.endsWith("==") ? 2 : frame.pcmBase64.endsWith("=") ? 1 : 0;
  const bytes = frame.pcmBase64.length / 4 * 3 - padding;
  const seconds = bytes / (2 * frame.sampleRate);
  if (bytes <= 0 || bytes % 2 || seconds > 2) throw new Error("Invalid PCM duration");
  return seconds;
}
export type Vec3 = readonly [number, number, number];
export interface ListenerPose { position: Vec3; forward: Vec3; up: Vec3 }
export function validPosition(value: Vec3): boolean {
  return Array.isArray(value) && value.length === 3 && value.every(n => Number.isFinite(n) && Math.abs(n) <= 10000);
}
export function validListener(pose: ListenerPose): boolean {
  if (!validPosition(pose.position) || !validPosition(pose.forward) || !validPosition(pose.up)) return false;
  const [a,b,c] = pose.forward, [x,y,z] = pose.up;
  return Math.hypot(a,b,c) > 0.001 && Math.hypot(x,y,z) > 0.001 &&
    Math.hypot(b*z-c*y,c*x-a*z,a*y-b*x) / (Math.hypot(a,b,c)*Math.hypot(x,y,z)) > 0.01;
}
export interface AvatarVoiceFrame { speaking: boolean; rms: number; jawOpen: number }
/** Envelope of samples from real playout, not a phoneme/viseme predictor. */
export function voiceEnvelope(samples: Float32Array, previousJaw = 0): AvatarVoiceFrame {
  let squared = 0;
  for (const sample of samples) if (Number.isFinite(sample)) squared += Math.min(1, sample * sample);
  const rms = Math.sqrt(squared / Math.max(1, samples.length));
  const target = Math.min(1, Math.max(0, (rms - 0.012) * 5));
  const safePrev = Number.isFinite(previousJaw) ? Math.max(0, Math.min(1, previousJaw)) : 0;
  const jawOpen = safePrev + (target - safePrev) * (target > safePrev ? 0.65 : 0.25);
  return { speaking: rms > 0.012, rms, jawOpen };
}
