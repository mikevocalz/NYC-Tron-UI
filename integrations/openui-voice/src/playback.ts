import { pcmDuration, type PcmFrame } from "./pcm.ts";

export interface PlaybackSink<Buffer> {
  decode(frame: PcmFrame): Promise<Buffer>;
  create(onEnded: (id: string) => void): {
    enqueue(buffer: Buffer): string;
    start(): void;
    stop(): void;
  };
}

/** Only explicit begin() activates a turn. An interrupted turn cannot be resurrected by delayed decode. */
export function createOrderedPlayback<Buffer>(sink: PlaybackSink<Buffer>, onError: (error: unknown) => void, maxBufferedSeconds = 12) {
  if (!Number.isFinite(maxBufferedSeconds) || maxBufferedSeconds < 2 || maxBufferedSeconds > 30) throw new Error("Invalid playback buffer budget");
  let current: {
    id: string;
    source: ReturnType<PlaybackSink<Buffer>["create"]>;
    pending: number;
    pendingFrames: number;
    buffers: Map<string, number>;
    frames: { frame: PcmFrame; duration: number }[];
    started: boolean;
  } | null = null;
  let disposed = false;
  // At most one native decode in flight across all turns. Native decode has
  // no cancellation API; synchronously release every waiting frame on stop.
  let worker: Promise<void> | null = null;
  const seen = new Set<string>();
  function stop(turnId?: string | null) {
    const old = current;
    if (!old || (turnId != null && old.id !== turnId)) return;
    current = null;
    old.frames.length = 0;
    old.buffers.clear();
    try { old.source.stop(); } catch (error) { onError(error); }
  }
  function fail(error: unknown) { stop(); onError(error); }
  function pump() {
    if (worker || !current?.frames.length) return;
    worker = Promise.resolve().then(async () => {
      while (current?.frames.length) {
        const active = current;
        const next = active.frames.shift()!;
        try {
          const buffer = await sink.decode(next.frame);
          if (current !== active) continue;
          const id = active.source.enqueue(buffer);
          active.buffers.set(id, next.duration);
          if (!active.started) { active.source.start(); active.started = true; }
        } catch (error) { if (current === active) fail(error); }
      }
    }).finally(() => {
      worker = null;
      if (current?.frames.length) pump();
    });
  }
  return {
    begin(turnId: string) {
      if (disposed || seen.has(turnId) || seen.size >= 4096 || !/^[a-z][a-z0-9-]{0,63}$/.test(turnId)) return false;
      stop();
      seen.add(turnId);
      const buffers = new Map<string, number>();
      let source: ReturnType<PlaybackSink<Buffer>["create"]>;
      try {
        source = sink.create(id => {
          const active = current;
          if (active?.id !== turnId) return;
          if (!buffers.has(id)) return;
          active.pending = Math.max(0, active.pending - (buffers.get(id) ?? 0));
          active.pendingFrames--;
          buffers.delete(id);
        });
      } catch (error) { onError(error); return false; }
      current = { id: turnId, source, pending: 0, pendingFrames: 0, buffers, frames: [], started: false };
      return true;
    },
    enqueue(frame: PcmFrame) {
      const active = current;
      if (!active || frame.turnId !== active.id) return false;
      let duration: number;
      try { duration = pcmDuration(frame); } catch (error) { fail(error); return false; }
      if (active.pending + duration > maxBufferedSeconds || active.pendingFrames >= 512) {
        fail(new Error("Spatial voice queue capacity exceeded"));
        return false;
      }
      active.pending += duration;
      active.pendingFrames++;
      active.frames.push({ frame: { ...frame }, duration });
      pump();
      return true;
    },
    stop,
    get bufferedSeconds() { return current?.pending ?? 0; },
    get turnId() { return current?.id ?? null; },
    async idle() { while (worker) await worker; },
    dispose() { disposed = true; stop(); },
  };
}
