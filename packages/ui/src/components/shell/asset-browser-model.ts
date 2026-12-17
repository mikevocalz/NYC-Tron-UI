export interface AssetEntry {
  readonly id: string;
  readonly name: string;
  readonly kind: "file" | "folder";
  /** In tree mode the containing folder ID. Omit for top-level assets. */
  readonly parentId?: string;
  readonly mediaType?: string;
  readonly byteLength?: number;
  readonly modifiedMs?: number;
  readonly thumbnailUri?: string;
}
export type AssetSort = "name" | "modified" | "size";
export interface AssetLocation { readonly id: string; readonly label: string }
export interface AssetRequest { readonly locationId: string; readonly expectedRevision: string; readonly entry: AssetEntry }
// Some embedded Hermes builds omit ICU. Keep numeric filenames ordered without
// coercing arbitrarily long runs of digits to an imprecise JS number.
function compareNatural(a: string, b: string): number {
  const left = a.toLowerCase().match(/\d+|\D+/g) ?? [];
  const right = b.toLowerCase().match(/\d+|\D+/g) ?? [];
  for (let i = 0; i < Math.min(left.length, right.length); i++) {
    let l = left[i]!, r = right[i]!;
    if (/^\d/.test(l) && /^\d/.test(r)) {
      l = l.replace(/^0+(?=\d)/, "");
      r = r.replace(/^0+(?=\d)/, "");
      if (l.length !== r.length) return l.length - r.length;
    }
    if (l !== r) return l < r ? -1 : 1;
  }
  return left.length - right.length;
}

export function filterAssets(entries: readonly AssetEntry[], query: string, sort: AssetSort): readonly AssetEntry[] {
  if (!["name", "modified", "size"].includes(sort)) throw new TypeError("Unknown asset sort");
  if (entries.length > 20_000) throw new RangeError("Page asset collections larger than 20000 entries");
  if (query.length > 256) throw new RangeError("Asset search is limited to 256 characters");
  const ids = new Set<string>();
  for (const entry of entries) {
    if (!entry.id || ids.has(entry.id) || !entry.name.length) throw new TypeError("Assets need distinct IDs and nonempty names");
    if (entry.byteLength !== undefined && (!Number.isSafeInteger(entry.byteLength) || entry.byteLength < 0)) throw new RangeError("Asset size must be nonnegative integer bytes");
    if (entry.modifiedMs !== undefined && !Number.isFinite(entry.modifiedMs)) throw new RangeError("Asset modification time must be finite");
    ids.add(entry.id);
  }
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const compare = typeof Intl !== "undefined" && typeof Intl.Collator === "function"
    ? new Intl.Collator(undefined, { numeric: true, sensitivity: "base" }).compare : compareNatural;
  return entries.filter(entry => words.every(word => `${entry.name} ${entry.mediaType ?? ""}`.toLocaleLowerCase().includes(word))).sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "folder" ? -1 : 1;
    const value = sort === "modified" ? (b.modifiedMs ?? -Infinity) - (a.modifiedMs ?? -Infinity)
      : sort === "size" ? (b.byteLength ?? -1) - (a.byteLength ?? -1) : 0;
    return (Number.isNaN(value) ? 0 : value) || compare(a.name, b.name) || (compare === compareNatural ? (a.id < b.id ? -1 : a.id === b.id ? 0 : 1) : a.id.localeCompare(b.id));
  });
}
export function selectAsset(visible: readonly AssetEntry[], selected: readonly string[], id: string,
  mode: "replace" | "toggle" | "range", anchor: string | null): readonly string[] {
  const index = visible.findIndex(entry => entry.id === id);
  if (index < 0) return selected;
  if (mode === "replace") return [id];
  if (mode === "toggle") return selected.includes(id) ? selected.filter(value => value !== id) : [...selected, id];
  const at = visible.findIndex(entry => entry.id === anchor);
  if (at < 0) return [id];
  return visible.slice(Math.min(at, index), Math.max(at, index) + 1).map(entry => entry.id);
}
export function formatAssetBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KiB", "MiB", "GiB", "TiB", "PiB"];
  let value = bytes / 1024, index = 0;
  while (value >= 1024 && index < units.length - 1) { value /= 1024; index++; }
  return `${Number(value.toFixed(1))} ${units[index]}`;
}

/** Preserve valid whitespace-only filenames while making them visible. */
export const assetDisplayName = (name: string): string => name.trim() ? name : JSON.stringify(name);

type TreeInfo = { level: number; position: number; count: number; expanded?: boolean };

/** Preserve sibling sorting and object identity. Use an explicit stack for deep catalogs. */
export function assetTree(entries: readonly AssetEntry[], expandedIds: readonly string[], sort: AssetSort) {
  const sorted = filterAssets(entries, "", sort);
  const byId = new Map(sorted.map(entry => [entry.id, entry]));
  const children = new Map<string | undefined, AssetEntry[]>();
  for (const entry of sorted) {
    if (entry.parentId !== undefined && byId.get(entry.parentId)?.kind !== "folder") {
      throw new TypeError("Every asset parent must be a folder on this page");
    }
    const siblings = children.get(entry.parentId);
    if (siblings) siblings.push(entry);
    else children.set(entry.parentId, [entry]);
  }
  const expanded = new Set(expandedIds);
  const visible: AssetEntry[] = [];
  const info = new Map<string, TreeInfo>();
  const stack = [{ items: children.get(undefined) ?? [], index: 0, show: true }];
  let visited = 0;
  while (stack.length) {
    const frame = stack[stack.length - 1]!;
    const entry = frame.items[frame.index++];
    if (!entry) { stack.pop(); continue; }
    visited++;
    const nested = children.get(entry.id);
    const open = expanded.has(entry.id);
    if (frame.show) {
      visible.push(entry);
      info.set(entry.id, { level: stack.length, position: frame.index, count: frame.items.length,
        ...(nested ? { expanded: open } : {}) });
    }
    if (nested) stack.push({ items: nested, index: 0, show: frame.show && open });
  }
  if (visited !== sorted.length) throw new TypeError("Asset folders cannot contain cycles");
  return { visible, info };
}
