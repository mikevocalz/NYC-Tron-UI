// The app's own route and pane state. Layouts read it and ask to change it;
// they never keep a copy. A tiny external store keeps it above every layout
// wrapper, so folding or switching shells cannot reset it.
import { useSyncExternalStore } from "react";

export interface AppState {
  readonly section: "notes" | "tasks" | "settings";
  readonly noteId: string;
  readonly masterOpen: boolean;
  readonly inspectorOpen: boolean;
  /** A draft typed into the detail pane, to prove it survives layout changes. */
  readonly draftTaps: number;
  readonly lastCommand: string;
}

let state: AppState = {
  section: "notes", noteId: "n1", masterOpen: false, inspectorOpen: false, draftTaps: 0, lastCommand: "none",
};
const listeners = new Set<() => void>();

export const appStore = {
  get: () => state,
  set(patch: Partial<AppState>) {
    state = { ...state, ...patch };
    for (const listener of [...listeners]) listener();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
};

export function useAppState(): AppState {
  return useSyncExternalStore(appStore.subscribe, appStore.get);
}
