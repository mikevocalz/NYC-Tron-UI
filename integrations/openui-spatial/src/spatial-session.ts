import { MAX_SPATIAL_RESPONSE_CHARS, parseSpatialResponse, spatialIdSchema, type SpatialPanel } from "./spatial-schema.ts";

export type SpatialTurnPhase = "streaming" | "complete" | "cancelled" | "error";
export interface SpatialPanelRef { turnId: string; panelId: string }
export interface SpatialTurn {
  id: string;
  lastSequence: number;
  phase: SpatialTurnPhase;
  response: string;
  dialogue: string;
  dismissed: readonly string[];
  pinned: readonly string[];
  allowedTargetPanelIds: readonly string[];
}
export interface SpatialSession {
  turns: readonly SpatialTurn[];
  selected: SpatialPanelRef | null;
}
export type SpatialStreamEvent =
  | { type: "turn.start"; turnId: string; allowedTargetPanelIds?: readonly string[] }
  | { type: "ui.delta"; turnId: string; sequence: number; delta: string }
  | { type: "dialogue.delta"; turnId: string; sequence: number; delta: string }
  | { type: "turn.finish"; turnId: string; sequence: number }
  | { type: "turn.cancel"; turnId: string; sequence: number }
  | { type: "turn.error"; turnId: string; sequence: number };
export type SpatialPanelCommand = "move" | "resize" | "close" | "pin";
export interface SpatialCommandProposal { target: SpatialPanelRef; operation: SpatialPanelCommand }
export const MAX_RETAINED_TURNS = 8;
const MAX_DIALOGUE_CHARS = 8_192;

export function canStartSpatialTurn(state: SpatialSession): boolean {
  return state.turns.length < MAX_RETAINED_TURNS || state.turns.some(t => t.phase !== "streaming" && t.pinned.length === 0);
}

export function createSpatialSession(): SpatialSession {
  return { turns: [], selected: null };
}
function identical(a: SpatialPanelRef | null, b: SpatialPanelRef): boolean {
  return a?.turnId === b.turnId && a?.panelId === b.panelId;
}
function replaceTurn(state: SpatialSession, turn: SpatialTurn): SpatialSession {
  const next = { ...state, turns: state.turns.map(t => t.id === turn.id ? turn : t) };
  return next.selected && !getSpatialPanel(next, next.selected) ? { ...next, selected: null } : next;
}
function terminate(state: SpatialSession, turn: SpatialTurn, phase: "cancelled" | "error", sequence: number): SpatialSession {
  // Never retain cancelled or malformed programs as interactable content.
  return replaceTurn(state, { ...turn, phase, lastSequence: sequence, response: "", pinned: [], dismissed: [] });
}

/** Feed normalized transport events into an app-owned Zustand store. Sequence is per turn;
 * stale deliveries, duplicate chunks and events after cancellation are ignored.
 * A skipped sequence is an error; retry with a new turn ID rather than displaying a corrupt program.
 */
export function reduceSpatialStream(state: SpatialSession, event: SpatialStreamEvent): SpatialSession {
  if (!spatialIdSchema.safeParse(event.turnId).success) return state;
  if (event.type === "turn.start") {
    if (!canStartSpatialTurn(state) || state.turns.some(t => t.id === event.turnId)) return state;
    const turns = [...state.turns];
    if (turns.length >= MAX_RETAINED_TURNS) {
      // Keep actively streaming or user-pinned content; evict only a finished unpinned turn.
      const removable = turns.findIndex(t => t.phase !== "streaming" && t.pinned.length === 0);
      if (removable < 0) return state;
      turns.splice(removable, 1);
    }
    const visible = new Set(visiblePanelContext(state).panels.map(p => p.panelId));
    const allowedTargetPanelIds = [...new Set((event.allowedTargetPanelIds ?? []).filter(id => visible.has(id)))].slice(0, 64);
    turns.push({ id: event.turnId, phase: "streaming", lastSequence: 0, response: "", dialogue: "", dismissed: [], pinned: [], allowedTargetPanelIds });
    return { turns, selected: state.selected && turns.some(t => t.id === state.selected?.turnId) ? state.selected : null };
  }
  const turn = state.turns.find(t => t.id === event.turnId);
  if (!turn || turn.phase !== "streaming" || !Number.isSafeInteger(event.sequence) || event.sequence <= turn.lastSequence) return state;
  if (event.sequence !== turn.lastSequence + 1) return terminate(state, turn, "error", event.sequence);
  if (event.type === "turn.cancel" || event.type === "turn.error") return terminate(state, turn, event.type === "turn.cancel" ? "cancelled" : "error", event.sequence);
  if (event.type === "turn.finish") {
    const complete = !turn.response.trim() || parseSpatialResponse(turn.response, false, turn.allowedTargetPanelIds).complete;
    return complete ? replaceTurn(state, { ...turn, phase: "complete", lastSequence: event.sequence }) : terminate(state, turn, "error", event.sequence);
  }
  if (typeof event.delta !== "string") return terminate(state, turn, "error", event.sequence);
  if (event.type === "ui.delta") {
    const response = turn.response + event.delta;
    return response.length <= MAX_SPATIAL_RESPONSE_CHARS
      ? replaceTurn(state, { ...turn, response, lastSequence: event.sequence })
      : terminate(state, turn, "error", event.sequence);
  }
  return replaceTurn(state, { ...turn, dialogue: (turn.dialogue + event.delta).slice(0, MAX_DIALOGUE_CHARS), lastSequence: event.sequence });
}

/** Host dismissal/interruption must abort its transport and cancel synchronously.
 * This invalidates all subsequent deliveries for the turn, even if network abort races.
 */
export function cancelSpatialTurn(state: SpatialSession, turnId: string): SpatialSession {
  const turn = state.turns.find(t => t.id === turnId && t.phase === "streaming");
  return turn ? terminate(state, turn, "cancelled", turn.lastSequence) : state;
}

/** Only visible, validated panels become model context. Actual poses and assets remain host-owned. */
export function getSpatialPanel(state: SpatialSession, ref: SpatialPanelRef): SpatialPanel | undefined {
  const turn = state.turns.find(t => t.id === ref.turnId && (t.phase === "complete" || t.phase === "streaming"));
  if (!turn || turn.dismissed.includes(ref.panelId)) return undefined;
  return parseSpatialResponse(turn.response, turn.phase === "streaming", turn.allowedTargetPanelIds).panels.find(p => p.id === ref.panelId);
}
export function selectSpatialPanel(state: SpatialSession, ref: SpatialPanelRef | null): SpatialSession {
  if (!ref) return state.selected ? { ...state, selected: null } : state;
  return getSpatialPanel(state, ref) && !identical(state.selected, ref) ? { ...state, selected: { ...ref } } : state;
}
/** A gaze/hand selection is set by the host. A voice tool may propose a command, not execute it. */
export function proposeSpatialCommand(state: SpatialSession, operation: SpatialPanelCommand, target = state.selected): SpatialCommandProposal | null {
  if (!target || !["move", "resize", "close", "pin"].includes(operation) || !getSpatialPanel(state, target)) return null;
  return { target: { ...target }, operation };
}
/** Call only after an authorized host action. Geometry changes are app-owned.
 * Close keeps a tombstone until the turn is evicted, so later chunks cannot reopen a panel.
 */
export function applySpatialCommand(state: SpatialSession, proposal: SpatialCommandProposal): SpatialSession {
  const { target, operation } = proposal;
  if (!getSpatialPanel(state, target)) return state;
  const turn = state.turns.find(t => t.id === target.turnId)!;
  if (operation === "close") return replaceTurn(state, { ...turn, dismissed: [...turn.dismissed, target.panelId], pinned: turn.pinned.filter(id => id !== target.panelId) });
  if (operation === "pin") return setSpatialPanelPinned(state, target, true);
  return state;
}
/** User-initiated pin/unpin; do not trap the scene at its capacity of eight turns. */
export function setSpatialPanelPinned(state: SpatialSession, ref: SpatialPanelRef, pinned: boolean): SpatialSession {
  if (!getSpatialPanel(state, ref)) return state;
  const turn = state.turns.find(t => t.id === ref.turnId)!;
  if (turn.pinned.includes(ref.panelId) === pinned) return state;
  return replaceTurn(state, { ...turn, pinned: pinned ? [...turn.pinned, ref.panelId] : turn.pinned.filter(id => id !== ref.panelId) });
}
export function visiblePanelContext(state: SpatialSession): {selected: SpatialPanelRef | null; panels: readonly (SpatialPanelRef & { title: string })[]} {
  const panels = state.turns.flatMap(turn => (turn.phase === "streaming" || turn.phase === "complete")
    ? parseSpatialResponse(turn.response, turn.phase === "streaming", turn.allowedTargetPanelIds).panels
      .filter(p => !turn.dismissed.includes(p.id)).map(p => ({turnId: turn.id, panelId: p.id, title: p.title}))
    : []);
  return { selected: state.selected, panels };
}
