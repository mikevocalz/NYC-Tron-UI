import { z } from "zod/v4";
import { spatialIdSchema, MAX_SPATIAL_RESPONSE_CHARS } from "./spatial-schema.ts";
import {
  applySpatialCommand, cancelSpatialTurn, getSpatialPanel, proposeSpatialCommand,
  reduceSpatialStream, selectSpatialPanel, visiblePanelContext,
  type SpatialCommandProposal, type SpatialPanelCommand, type SpatialPanelRef,
  type SpatialSession, type SpatialStreamEvent,
} from "./spatial-session.ts";

const turnId = spatialIdSchema;
const seq = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const eventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("turn.start"), turnId, allowedTargetPanelIds: z.array(spatialIdSchema).max(64).optional() }).strict(),
  z.object({ type: z.literal("dialogue.delta"), turnId, sequence: seq, delta: z.string().max(8192) }).strict(),
  z.object({ type: z.literal("ui.delta"), turnId, sequence: seq, delta: z.string().max(MAX_SPATIAL_RESPONSE_CHARS) }).strict(),
  z.object({ type: z.literal("turn.finish"), turnId, sequence: seq }).strict(),
  z.object({ type: z.literal("turn.error"), turnId, sequence: seq }).strict(),
  z.object({ type: z.literal("turn.cancel"), turnId, sequence: seq }).strict(),
]);

/** Only these event shapes may cross the app's transport boundary. */
export function decodeSpatialEvent(value: unknown): SpatialStreamEvent {
  return eventSchema.parse(value);
}
export interface SpatialSessionStore {
  getState(): SpatialSession;
  /** Synchronous update, e.g. Zustand set(state => ...). */
  update(reducer: (previous: SpatialSession) => SpatialSession): void;
}
export type InputModality = "text" | "voice" | "gaze" | "hand" | "controller" | "unknown";
export interface SpatialUserRequest {
  turnId: string;
  text: string;
  modality: InputModality;
  context: ReturnType<typeof visiblePanelContext>;
}
export type SpatialTurnTransport = (request: SpatialUserRequest, signal: AbortSignal) => AsyncIterable<unknown>;

/** A host-authored selection, never an inferred eye or hand pose. Hover is distinct from activation. */
export interface SpatialPanelInput {
  turnId: string;
  panelId: string;
  kind: "focus" | "blur" | "select";
  source: InputModality;
}

export interface SpatialRuntimeOptions {
  store: SpatialSessionStore;
  transport: SpatialTurnTransport;
  /** Return true only after the host approves a specific, currently visible proposal. */
  authorizeCommand?: (proposal: SpatialCommandProposal) => boolean;
  /** For move/resize, host applies its own anchored geometry (never model coordinates). */
  executeCommand?: (proposal: SpatialCommandProposal) => boolean;
}
export function createSpatialRuntime({ store, transport, authorizeCommand, executeCommand }: SpatialRuntimeOptions) {
  const interaction = createSpatialInteraction({ store, authorizeCommand, executeCommand });
  let active: { turnId: string; abort: AbortController } | null = null;
  const used = new Set<string>();
  let disposed = false;
  function cancel() {
    const task = active;
    if (!task) return;
    active = null;
    store.update(state => cancelSpatialTurn(state, task.turnId));
    task.abort.abort();
  }
  function error(id: string) {
    store.update(state => {
      const turn = state.turns.find(t => t.id === id && t.phase === "streaming");
      return turn ? reduceSpatialStream(state, { type: "turn.error", turnId: id, sequence: turn.lastSequence + 1 }) : state;
    });
  }
  async function submit(id: string, text: string, modality: InputModality = "text") {
    if (disposed || !spatialIdSchema.safeParse(id).success || used.has(id) || store.getState().turns.some(t => t.id === id) ||
      typeof text !== "string" || !text.trim() || text.length > 8192 ||
      !["text", "voice", "gaze", "hand", "controller", "unknown"].includes(modality)) {
      throw new Error("Invalid or reused spatial turn input");
    }
    cancel();
    if (used.size >= 4096) throw new Error("Reset the spatial runtime before starting more turns");
    used.add(id);
    const context = visiblePanelContext(store.getState());
    // Only host-visible IDs are eligible targets. Remote starts cannot widen them.
    const allowedTargetPanelIds = context.panels.map(p => p.panelId);
    store.update(prev => reduceSpatialStream(prev, { type: "turn.start", turnId: id, allowedTargetPanelIds }));
    if (!store.getState().turns.some(t => t.id === id && t.phase === "streaming")) return "unavailable" as const;
    const task = { turnId: id, abort: new AbortController() };
    active = task;
    try {
      let seenStart = false;
      let seenDelta = false;
      for await (const value of transport({ turnId: id, text: text.trim(), modality, context }, task.abort.signal)) {
        if (active !== task || task.abort.signal.aborted) break;
        const event = decodeSpatialEvent(value);
        if (event.turnId !== id) throw new Error("Mismatched spatial turn");
        if (event.type === "turn.start") {
          if (seenStart || seenDelta) throw new Error("Duplicate or late spatial start");
          seenStart = true;
          continue;
        }
        seenDelta = true;
        store.update(prev => reduceSpatialStream(prev, event));
        if (store.getState().turns.find(t => t.id === id)?.phase !== "streaming") { task.abort.abort(); break; }
      }
      if (active === task) error(id); // A truncated transport is never a completed turn.
    } catch {
      if (active === task) error(id);
    } finally {
      if (active === task) {
        active = null;
        task.abort.abort(); // Also releases the provider/HTTP body after terminal events.
      }
    }
    return store.getState().turns.find(t => t.id === id)?.phase ?? "unavailable";
  }
  return { ...interaction, submit, cancel, dispose() { disposed = true; cancel(); interaction.dispose(); } };
}

/** Shared input/context/command controller for typed and live audio transports. */
export function createSpatialInteraction({ store, authorizeCommand, executeCommand }: Omit<SpatialRuntimeOptions, "transport">) {
  let focus: SpatialPanelRef | null = null;
  let disposed = false;
  return {
    /** Focus does not implicitly authorize a command or change the selection. */
    input(event: SpatialPanelInput) {
      if (disposed) return;
      const ref = { turnId: event.turnId, panelId: event.panelId };
      if (event.kind === "blur") {
        if (focus?.turnId === ref.turnId && focus.panelId === ref.panelId) focus = null;
        return;
      }
      if (!getSpatialPanel(store.getState(), ref)) return;
      if (event.kind === "focus") focus = ref;
      if (event.kind === "select") store.update(prev => selectSpatialPanel(prev, ref));
    },
    selectFocused() {
      if (disposed || !focus || !getSpatialPanel(store.getState(), focus)) return false;
      const ref = focus;
      store.update(prev => selectSpatialPanel(prev, ref));
      return true;
    },
    context: () => visiblePanelContext(store.getState()),
    /** Must be invoked by trusted host code after an explicit user/tool confirmation. Default deny. */
    requestCommand(operation: SpatialPanelCommand, target?: SpatialPanelRef) {
      if (disposed) return false;
      const proposal = proposeSpatialCommand(store.getState(), operation, target);
      if (!proposal) return false;
      try {
        if (authorizeCommand?.(proposal) !== true || !getSpatialPanel(store.getState(), proposal.target)) return false;
        if ((operation === "move" || operation === "resize") && executeCommand?.(proposal) !== true) return false;
        if (!getSpatialPanel(store.getState(), proposal.target)) return false;
        store.update(prev => applySpatialCommand(prev, proposal));
        return true;
      } catch { return false; }
    },
    dispose() { disposed = true; focus = null; },
  };
}

/** Consume bounded NDJSON from the host's authenticated fetch response.
 * No AI credentials or fetch URL are accepted here. A malformed or truncated line fails closed.
 * Cancelling the caller's signal aborts the reader even while blocked on network I/O.
 */
export async function* readSpatialNDJSON(body: ReadableStream<Uint8Array>, signal?: AbortSignal): AsyncGenerator<SpatialStreamEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let pending = "";
  const MAX_LINE = 240_000; // JSON-escaped UTF-16 worst case plus the event envelope.
  const abort = () => { void reader.cancel().catch(() => {}); };
  signal?.addEventListener("abort", abort, { once: true });
  try {
    if (signal?.aborted) return;
    while (true) {
      const { done, value } = await reader.read();
      if (signal?.aborted) return;
      if (done) {
        pending += decoder.decode();
        if (pending.trim()) throw new Error("Truncated spatial event");
        return;
      }
      pending += decoder.decode(value, { stream: true });
      let index: number;
      while ((index = pending.indexOf("\n")) >= 0) {
        const line = pending.slice(0, index).trim();
        pending = pending.slice(index + 1);
        if (line.length > MAX_LINE) throw new Error("Spatial event too large");
        if (line) yield decodeSpatialEvent(JSON.parse(line));
        if (signal?.aborted) return;
      }
      if (pending.length > MAX_LINE) throw new Error("Spatial event too large");
    }
  } finally {
    signal?.removeEventListener("abort", abort);
    try { await reader.cancel(); } catch { /* The transport already closed. */ }
    reader.releaseLock();
  }
}
