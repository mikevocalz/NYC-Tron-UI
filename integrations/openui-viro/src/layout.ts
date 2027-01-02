import type { SpatialLeaf } from "@nyc-tron/openui-spatial/schema";

export type Row = {
  key: string;
  leaf: SpatialLeaf;
  height: number;
  text?: string;
  assetId?: string;
  chartIndex?: number;
};
export type Page = readonly Row[];
export interface PanelLayout {
  scale: number;
  innerWidth: number;
  bodyHeight: number;
  headerY: number;
  footerY: number;
  bodyTop: number;
  pages: readonly Page[];
}
export const GAP = 0.025;
export const LINE_HEIGHT = 0.06;
export const BODY_FONT = 40;
export const BUTTON_HEIGHT = 0.135;
export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
export const validVector = (value: unknown): value is [number, number, number] =>
  Array.isArray(value) && value.length === 3 && value.every((n) => typeof n === "number" && Number.isFinite(n));
/* The model schema has narrower generated bounds. User-driven native Viro resize accepts the kit limits. */
export const validPanelSize = (w: number, h: number) =>
  Number.isFinite(w) && Number.isFinite(h) && w >= 0.7 && w <= 3.3 && h >= 0.25 && h <= 3;
export const activePage = (page: number | undefined, length: number) =>
  clamp(Number.isFinite(page) ? Math.trunc(page!) : 0, 0, Math.max(0, length - 1));

/** Conservative wrapping, retaining all Unicode code points and line breaks. */
export function wrapLines(text: string, maxCharacters: number): string[] {
  const cap = Math.max(1, Math.floor(maxCharacters));
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/ +/u)) {
      const chars = [...word];
      if (line && [...line].length + 1 + chars.length > cap) { lines.push(line); line = ""; }
      if (chars.length > cap) {
        if (line) { lines.push(line); line = ""; }
        while (chars.length > cap) lines.push(chars.splice(0, cap).join(""));
      }
      const tail = chars.join("");
      if (line && tail) line += " ";
      line += tail;
    }
    lines.push(line);
  }
  return lines;
}
export function fitMedia(width: number, height: number, ratio = 16 / 9): { width: number; height: number } {
  const safe = Number.isFinite(ratio) && ratio > 0 ? ratio : 16 / 9;
  const w = Math.min(width, height * safe);
  return { width: w, height: w / safe };
}

/** Native Viro scroll rows compress depth; use pages instead to preserve actual model dimensions. */
export function layoutPanel(width: number, height: number, leaves: readonly SpatialLeaf[]): PanelLayout {
  if (!validPanelSize(width, height)) throw new RangeError("Invalid spatial panel dimensions");
  const scale = Math.min(1, width / 1.1, height / 0.8);
  const w = width / scale, h = height / scale;
  const innerWidth = w - 0.14;
  const headerY = h / 2 - 0.07 - 0.065;
  const footerY = -h / 2 + 0.07 + BUTTON_HEIGHT / 2;
  const bodyTop = headerY - 0.065 - GAP;
  const bodyHeight = bodyTop - (footerY + BUTTON_HEIGHT / 2 + GAP);
  const rows: Row[] = [];
  const chars = Math.max(6, Math.floor(innerWidth / 0.05));
  const linesPerRow = Math.max(1, Math.floor(bodyHeight / LINE_HEIGHT));
  for (const leaf of leaves) {
    if (leaf.type === "Text" || leaf.type === "Metric" || leaf.type === "Badge") {
      const text = leaf.type === "Text" ? leaf.text : leaf.type === "Metric" ? leaf.label + ": " + leaf.value : leaf.label;
      const lines = wrapLines(text, chars);
      for (let i = 0; i < lines.length; i += linesPerRow) {
        const part = lines.slice(i, i + linesPerRow);
        rows.push({ key: leaf.key + ":text:" + i, leaf, text: part.join("\n"), height: LINE_HEIGHT * part.length });
      }
    } else if (leaf.type === "Chart") {
      leaf.values.forEach((_, chartIndex) => rows.push({ key: leaf.key + ":chart:" + chartIndex, leaf, chartIndex, height: 0.18 }));
    } else if (leaf.type === "ImageGallery") {
      leaf.assetIds.forEach((assetId, i) => rows.push({ key: leaf.key + ":asset:" + i, leaf, assetId, height: Math.min(bodyHeight, 0.40) }));
    } else if (leaf.type === "ActionButton" || leaf.type === "SpatialAction") {
      rows.push({ key: leaf.key, leaf, height: BUTTON_HEIGHT });
    } else {
      rows.push({ key: leaf.key, leaf, height: Math.min(bodyHeight, 0.52) });
    }
  }
  const pages: Row[][] = [[]];
  let taken = 0;
  for (const row of rows) {
    const extra = pages[pages.length - 1]!.length ? GAP : 0;
    if (taken + extra + row.height > bodyHeight + 1e-9) { pages.push([]); taken = 0; }
    const target = pages[pages.length - 1]!;
    if (target.length) taken += GAP;
    target.push(row);
    taken += row.height;
  }
  return { scale, innerWidth, bodyHeight, headerY, footerY, bodyTop, pages };
}
export function chartRatio(values: readonly number[], value: number): number {
  const max = values.reduce((m, n) => Math.max(m, Math.abs(n)), 0);
  return max > 0 && Number.isFinite(max) && Number.isFinite(value) ? clamp(value / max, -1, 1) : 0;
}
