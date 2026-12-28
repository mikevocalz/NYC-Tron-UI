/** Anything registered with {@linkcode createBindingRegistry}: one entry per binding id. */
export interface KeyedBinding { readonly binding: string }

/** Removes one registration; calling it again does nothing. */
export interface BindingRegistration { remove(): void }

/** Handle returned by {@linkcode createBindingRegistry}. */
export interface BindingRegistry<T extends KeyedBinding> {
  register(bindings: readonly T[]): BindingRegistration;
}

/**
 * Union of the bindings every mounted keyboard hook asked for, pushed to a
 * native module as one list after each change. Two hooks never clobber each
 * other's registrations, and when two register the same `binding` id the
 * first one registered wins (so it keeps the title an iPad shortcut overlay
 * shows). Pure, with no platform imports.
 */
export function createBindingRegistry<T extends KeyedBinding>(push: (bindings: T[]) => void): BindingRegistry<T> {
  const sets = new Map<symbol, readonly T[]>();
  const flush = () => {
    const merged = new Map<string, T>();
    for (const list of sets.values()) for (const b of list) if (!merged.has(b.binding)) merged.set(b.binding, b);
    push([...merged.values()]);
  };
  return {
    register(bindings) {
      const token = Symbol("bindings");
      sets.set(token, bindings);
      flush();
      let live = true;
      return { remove() { if (!live) return; live = false; sets.delete(token); flush(); } };
    },
  };
}
