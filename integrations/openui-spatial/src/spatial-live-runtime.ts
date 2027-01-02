import { decodeSpatialEvent, createSpatialInteraction, type SpatialRuntimeOptions } from "./spatial-runtime.ts";
import { cancelSpatialTurn, reduceSpatialStream, visiblePanelContext } from "./spatial-session.ts";

export interface SpatialAudioFrame {
  turnId: string;
  pcmBase64: string;
  sampleRate: number;
  channels: number;
}
export interface SpatialAudioOutput {
  begin(turnId: string): boolean;
  enqueue(frame: SpatialAudioFrame): boolean;
  stop(turnId?: string | null): void;
}
export interface SpatialLiveRuntimeOptions extends Omit<SpatialRuntimeOptions, "transport"> {
  audio: SpatialAudioOutput;
  /** Close/reconnect the provider in the host when this control layer rejects its protocol. */
  onError(error: Error): void;
}
/** Callback bridge for duplex providers. Pass its onEvent, onOutputAudio,
 * onOutputStop, getAllowedTargetPanelIds and getPanelContext to the Live adapter.
 * The host remains responsible for opening/closing the actual provider and microphone.
 */
export function createSpatialLiveRuntime({ store, audio, onError, ...options }: SpatialLiveRuntimeOptions) {
  const interaction = createSpatialInteraction({ store, ...options });
  let active: string | null = null;
  let audioTurn: string | null = null;
  let stoppedActive: string | null = null;
  let disposed = false;
  const used = new Set<string>();
  function stopAudio(turnId?: string | null) {
    if (turnId != null && audioTurn !== turnId) return;
    audioTurn = null;
    audio.stop(turnId);
  }
  function cancel() {
    const id = active;
    active = null;
    if (id) store.update(prev => cancelSpatialTurn(prev, id));
    stopAudio();
  }
  function fail() {
    if (disposed) return;
    disposed = true;
    try { cancel(); } catch { /* Audio cleanup was attempted. */ }
    interaction.dispose();
    onError(new Error("Spatial live session rejected or audio unavailable"));
  }
  return {
    ...interaction,
    onEvent(value: unknown) {
      if (disposed) return;
      try {
        const event = decodeSpatialEvent(value);
        if (event.type === "turn.start") {
          if (active || used.has(event.turnId) || used.size >= 4096 || store.getState().turns.some(turn => turn.id === event.turnId)) return fail();
          used.add(event.turnId);
          const targetIds = new Set(visiblePanelContext(store.getState()).panels.map(p => p.panelId));
          store.update(prev => reduceSpatialStream(prev, { ...event, allowedTargetPanelIds: (event.allowedTargetPanelIds ?? []).filter(id => targetIds.has(id)) }));
          if (!store.getState().turns.some(t => t.id === event.turnId && t.phase === "streaming")) return fail();
          active = event.turnId;
          stoppedActive = null;
        } else {
          // Old, cancelled and completed turn callbacks are not resurrected.
          if (event.turnId !== active) return;
          store.update(prev => reduceSpatialStream(prev, event));
          const turn = store.getState().turns.find(t => t.id === event.turnId);
          if (!turn || turn.phase === "error") return fail();
          if (turn.phase !== "streaming") {
            active = null;
            if (turn.phase === "cancelled") stopAudio(event.turnId);
            // Successful finish deliberately allows queued speech to drain.
          }
        }
      } catch { fail(); }
    },
    onOutputAudio(frame: SpatialAudioFrame) {
      if (disposed || frame.turnId !== active || frame.turnId === stoppedActive) return;
      try {
        if (audioTurn !== frame.turnId) {
          if (!audio.begin(frame.turnId)) return fail();
          audioTurn = frame.turnId;
        }
        if (!audio.enqueue(frame)) fail();
      } catch { fail(); }
    },
    onOutputStop(event: { turnId: string | null }) {
      if (disposed) return;
      if (active && (event.turnId === null || event.turnId === active)) stoppedActive = active;
      try { stopAudio(event.turnId); } catch { fail(); }
      // Provider sends turn.cancel separately. Stop audio immediately without changing UI state here.
    },
    getAllowedTargetPanelIds: () => [...new Set(interaction.context().panels.map(p => p.panelId))].slice(0, 64),
    getPanelContext: interaction.context,
    cancel,
    dispose() {
      if (disposed) return;
      disposed = true;
      cancel();
      interaction.dispose();
    },
  };
}
