import { useEffect, useLayoutEffect, useRef } from "react";
import type { KeyChord } from "@nyc-tron/ui/components/shell/shortcut-model";
import type { KeyboardMap, KeyboardMapEntry } from "@nyc-tron/ui/components/shell/keyboard-map";
import { HardwareKeys } from "./specs/HardwareKeys.nitro.ts";
import { createBindingRegistry, toKeyBindingRecord, toKeyChord } from "./key-bindings.ts";

/** Options for {@linkcode useHardwareKeyboard}. Same contract as `@nyc-tron/hardware-keys`. */
export interface UseHardwareKeyboardOptions {
  /** The commands and bindings, from `createKeyboardMap` in `@nyc-tron/ui/components/shell/keyboard-map`. */
  map: KeyboardMap;
  /** Runs the command a keydown resolved to. */
  onCommand: (entry: KeyboardMapEntry, chord: KeyChord) => void;
  /** Active scopes, innermost first; `"global"` is implied. */
  activeScopes?: readonly string[];
  /** Pause dispatch, e.g. while a sheet that owns the keyboard is open. @default true */
  enabled?: boolean;
}

let shared: { keys: HardwareKeys; registry: ReturnType<typeof createBindingRegistry> } | undefined;

/** One native object per JS runtime, so every hook's bindings merge into one UIKeyCommand set. */
function hardwareKeys() {
  if (shared === undefined) {
    const keys = new HardwareKeys();
    shared = { keys, registry: createBindingRegistry(bindings => keys.setBindings(bindings)) };
  }
  return shared;
}

/** True when this platform delivers hardware keys (Android 9+, every NitroUI iOS). */
export function isHardwareKeysAvailable(): boolean {
  return hardwareKeys().keys.isSupported;
}

/**
 * Dispatches hardware keyboard shortcuts in a NitroUI app. Bindings become
 * UIKeyCommands on iOS (listed in the iPad Command-key overlay) and
 * unhandled-key matches on Android. A focused native text field keeps its
 * typing and its editing chords on both platforms before this hook sees them.
 */
export function useHardwareKeyboard(options: UseHardwareKeyboardOptions): void {
  const { map, enabled = true } = options;
  const latest = useRef(options);
  useLayoutEffect(() => { latest.current = options; });
  useEffect(() => {
    if (!enabled) return;
    const { keys, registry } = hardwareKeys();
    const registration = registry.register(map.nativeBindings().map(toKeyBindingRecord));
    const listener = keys.addOnChordListener(record => {
      const current = latest.current;
      if (current.enabled === false || current.map !== map || record.recording) return;
      const chord = toKeyChord(record);
      // Native text fields consume their own keys before an unhandled-key or
      // key-command match, so no key reaches here while one is typing.
      const entry = map.resolve(chord, { activeScopes: current.activeScopes, textInputFocused: false });
      if (entry) current.onCommand(entry, chord);
    });
    return () => {
      listener.remove();
      registration.remove();
    };
  }, [map, enabled]);
}
