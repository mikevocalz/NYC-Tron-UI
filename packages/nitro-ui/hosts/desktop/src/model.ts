export type Action = {
  id: string
  label: string
  disabled?: boolean
  symbolName?: string
  shortcut?: string
}
export type Controls = {
  items: readonly Action[]
  onSelect: (id: string) => void
}
export type Sources = Controls & { selectedId?: string }
export type Toolbar = Controls & { title: string }

export function indexed<T extends { id: string }>(items: readonly T[]) {
  const byId = new Map<string, T>()
  for (const item of items) {
    if (!item.id.trim() || byId.has(item.id)) throw new Error('Missing or duplicate ID: ' + item.id)
    byId.set(item.id, item)
  }
  return byId
}

// Native events can outlive a menu revision. Never infer selection from the event.
export function dispatcher({items, onSelect}: Controls) {
  const current = indexed(items)
  return (id: string) => {
    const action = current.get(id)
    if (action && !action.disabled) onSelect(id)
  }
}

type Modifier = 'command' | 'control' | 'alternate' | 'shift'
type KeyHost = {
  addOnKeyPressedListener(key: string, modifiers: Modifier[], run: () => void): {remove(): void}
}
export function bindKeys(host: KeyHost, platform: 'macos' | 'windows', controls: Controls) {
  const run = dispatcher(controls)
  const bindings = new Set<string>()
  const subscriptions: {remove(): void}[] = []
  function dispose() {
    for (const sub of subscriptions.splice(0).reverse()) sub.remove()
  }
  try {
    for (const item of controls.items) {
      if (!item.shortcut || item.disabled) continue
      const parts = item.shortcut.toLowerCase().split('+')
      const key = parts.pop()!
      const mods = parts.map((part): Modifier => {
        if (part === 'cmdorctrl') return platform === 'macos' ? 'command' : 'control'
        if (part === 'alt') return 'alternate'
        if (part === 'shift') return 'shift'
        throw new Error('Unsupported modifier: ' + part)
      }).sort()
      const combo = [...mods,key].join('+')
      if (!/^[a-z0-9]$/.test(key) || new Set(mods).size !== mods.length || bindings.has(combo)) {
        throw new Error('Invalid or duplicate shortcut: ' + combo)
      }
      bindings.add(combo)
      subscriptions.push(host.addOnKeyPressedListener(key, mods, () => run(item.id)))
    }
  } catch (error) {
    dispose()
    throw error
  }
  return dispose
}

export type Row = {id:string, cells:readonly string[]}
export function gridItems(rows: readonly Row[], count: number) {
  indexed(rows)
  return prepareListRows(rows,count)
}

// ListDataSource already rejects duplicate (type,key) pairs before updating its snapshot.
// The renderer path avoids building a second 100,000-entry index.
export function prepareListRows(rows: readonly Row[], count: number) {
  if (!Number.isInteger(count) || count < 1) throw new Error('Columns required')
  return rows.map(data => {
    if (!data.id.trim()) throw new Error("Missing row ID")
    if (data.cells.length !== count) throw new Error('Incorrect cell count: ' + data.id)
    return { key:data.id, type:'row' as const, data }
  })
}
