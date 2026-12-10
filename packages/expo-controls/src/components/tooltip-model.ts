type DescriptionRefs = string | readonly string[] | undefined;

/** Add the transient tooltip without discarding authored descriptions. */
export function tooltipDescriptionIDs(describedBy: DescriptionRefs, tooltipID: string): string {
  const authored = typeof describedBy === "string" ? describedBy : describedBy?.join(" ") ?? "";
  return [...new Set([...authored.split(/\s+/).filter(Boolean), tooltipID])].join(" ");
}
