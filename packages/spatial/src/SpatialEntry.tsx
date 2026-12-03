/**
 * Inline-first entry point for a spatial session.
 *
 * The children are the app's ordinary 2D screen and stay mounted in every
 * state, so a refused, ended or lost session returns the user to exactly what
 * they were looking at. The component adds one button (enter or exit) and a
 * polite live status line; it never navigates and owns no product state.
 */
import { useEffect, useRef, type ReactNode } from "react";
import { AppState, Text, View } from "react-native";
import { createStore, type StoreApi } from "zustand/vanilla";
import { useStore } from "zustand";
import { Button } from "@nyc-tron/ui/components/Button";
import {
  chooseSpatialProvider,
  type SpatialProvider, type SpatialSession, type SpatialSessionSnapshot, type SpatialStartRequest,
  type SpatialStartResult, type SpatialProviderChoice,
} from "@nyc-tron/core/spatial-provider";

export interface SpatialEntryLabels {
  /** Button that starts the session, e.g. "View in VR". */
  readonly enter: string;
  /** Button that ends it, e.g. "Exit VR". */
  readonly exit: string;
  readonly checking?: string;
  readonly starting?: string;
  readonly active?: string;
  readonly paused?: string;
  /** Shown when no provider supports the mode. Omit to show nothing. */
  readonly unavailable?: string;
  /** Shown after a start request falls back; receives the reason code. */
  readonly refused?: (reason: string) => string;
  /** Shown after the system or device ended the session. */
  readonly lost?: string;
}

const defaultLabels: Required<Omit<SpatialEntryLabels, "enter" | "exit" | "unavailable">> = {
  checking: "Checking for a headset…",
  starting: "Starting…",
  active: "Session running",
  paused: "Session paused",
  refused: reason => "Could not start (" + reason + "). You can keep using this screen.",
  lost: "The session ended. You are back on this screen.",
};

export interface SpatialEntryProps {
  /** Providers in the app's order of preference. Keep the array stable. */
  readonly providers: readonly SpatialProvider[];
  readonly request: SpatialStartRequest;
  readonly labels: SpatialEntryLabels;
  readonly children: ReactNode;
  readonly onSessionChange?: (snapshot: SpatialSessionSnapshot | null) => void;
  readonly testID?: string;
  readonly className?: string;
}

type EntryState = {
  choice: SpatialProviderChoice | null;
  session: SpatialSession | null;
  snapshot: SpatialSessionSnapshot | null;
  pending: boolean;
  notice: string | null;
};

export function SpatialEntry({ providers, request, labels, children, onSessionChange, testID, className }: SpatialEntryProps) {
  const storeRef = useRef<StoreApi<EntryState> | null>(null);
  storeRef.current ??= createStore<EntryState>(() => ({ choice: null, session: null, snapshot: null, pending: false, notice: null }));
  const store = storeRef.current;
  const state = useStore(store);
  const text = { ...defaultLabels, ...labels };
  const onChangeRef = useRef(onSessionChange);
  onChangeRef.current = onSessionChange;

  // Detect on mount and each time the app returns to the foreground:
  // headsets connect, permissions change and runtimes restart meanwhile.
  useEffect(() => {
    let cancelled = false;
    const detect = () => {
      chooseSpatialProvider(providers, request.mode).then(choice => { if (!cancelled) store.setState({ choice }); },
        () => { if (!cancelled) store.setState({ choice: { provider: null, capabilities: [], fallbackReason: "unknown" } }); });
    };
    detect();
    const sub = AppState.addEventListener("change", next => { if (next === "active") detect(); });
    return () => { cancelled = true; sub.remove(); };
  }, [providers, request.mode, store]);

  // End a running session when the entry unmounts; the app owns any other lifetime.
  useEffect(() => () => { void store.getState().session?.end(); }, [store]);

  const start = async () => {
    const provider = store.getState().choice?.provider;
    if (!provider || store.getState().pending) return;
    store.setState({ pending: true, notice: null });
    let result: SpatialStartResult;
    try {
      result = await provider.start(request);
    } catch (error) {
      result = { kind: "fallback", reason: "start-failed", message: error instanceof Error ? error.message : String(error) };
    }
    if (result.kind === "fallback") {
      store.setState({ pending: false, notice: text.refused(result.reason) });
      return;
    }
    const session = result.session;
    const unsubscribe = session.subscribe(snapshot => {
      const ended = snapshot.state === "ended" || snapshot.state === "lost";
      const systemEnded = snapshot.state === "lost" || (snapshot.state === "ended" && snapshot.reason === "user");
      store.setState({
        snapshot: ended ? null : snapshot,
        session: ended ? null : session,
        notice: ended && systemEnded ? text.lost : null,
      });
      onChangeRef.current?.(ended ? null : snapshot);
      if (ended) unsubscribe();
    });
    const snapshot = session.snapshot();
    store.setState({ pending: false, session, snapshot });
    onChangeRef.current?.(snapshot);
  };

  const stop = () => { void store.getState().session?.end(); };

  const { choice, snapshot, pending, notice } = state;
  const supported = choice?.provider != null;
  const status = !choice ? text.checking
    : pending ? text.starting
    : snapshot?.state === "active" ? text.active
    : snapshot?.state === "paused" ? text.paused
    : notice ?? (supported ? null : labels.unavailable ?? null);

  return (
    <View testID={testID} {...{ className }} style={{ flex: 1 }}>
      {children}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        {snapshot
          ? <Button title={text.exit} variant="secondary" onPress={stop} testID={testID ? testID + "-exit" : undefined} />
          : supported
            ? <Button title={text.enter} loading={pending} onPress={() => { void start(); }} testID={testID ? testID + "-enter" : undefined} />
            : null}
        <Text accessibilityLiveRegion="polite" role="status" {...{ className: "text-text-muted" }}
          testID={testID ? testID + "-status" : undefined}>{status ?? ""}</Text>
      </View>
    </View>
  );
}
