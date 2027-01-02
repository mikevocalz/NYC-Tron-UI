import { wholePercent } from "../feedback/progress-model.ts";
export function moveById<T extends { readonly id: string }>(items: readonly T[], id: string, delta: -1 | 1): readonly T[] {
  const from = items.findIndex(item => item.id === id);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= items.length || new Set(items.map(item => item.id)).size !== items.length) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

export function toggleRelatedId(ids: readonly string[], id: string, limit?: number): readonly string[] {
  if (!id.trim()) return ids;
  if (ids.includes(id)) return ids.filter(value => value !== id);
  if (limit !== undefined && ids.length >= Math.max(0, limit)) return ids;
  return [...ids, id];
}

export function uploadPercent(value?: number): number | undefined {
  return value === undefined || !Number.isFinite(value) ? undefined : wholePercent(value);
}
