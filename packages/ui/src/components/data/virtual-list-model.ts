/** Offset on the scroll axis, measured from the first item. */
export function isListOffset(value: number): boolean {
  return Number.isFinite(value) && value >= 0;
}

/** Let FlatList reach unmounted rows without guessing their heights. */
export function fixedRowLayout(height: number | undefined) {
  if (height === undefined) return undefined;
  if (!Number.isFinite(height) || height <= 0) throw new RangeError("VirtualList fixedRowHeight must be positive and finite");
  return (_items: unknown, index: number) => ({ index, length: height, offset: index * height });
}
