import { createLibrary, createParser, defineComponent, type ElementNode, type ParseResult } from "@openuidev/lang-core";
import { z } from "zod/v4";

// This is a separate, backend-safe vocabulary layered on the same OpenUI engine.
// Keep the ordinary Tron schema unchanged; never import Viro or React from here.
export const MAX_SPATIAL_RESPONSE_CHARS = 32_768;
export const MAX_SPATIAL_STATEMENTS = 96;
export const MAX_SPATIAL_PANELS = 8;
export const MAX_SPATIAL_LEAVES = 16;
export const spatialIdSchema = z.string().regex(/^[a-z][a-z0-9-]{0,63}$/);
const key = spatialIdSchema;
const assetId = spatialIdSchema;
const label = z.string().min(1).max(160);
const text = z.string().min(1).max(2_000);
const tone = z.enum(["neutral", "info", "success", "danger", "accent"]);
const anchor = z.enum(["world", "head", "hand", "app-window"]);
const dimension = {
  width: z.number().min(0.7).max(3),
  height: z.number().min(0.45).max(2),
  distance: z.number().min(0.5).max(6),
};

const textDefinition = defineComponent({
  name: "Text", description: "Plain text with a stable key for its panel", component: null,
  props: z.object({ key, text }),
});
const metricDefinition = defineComponent({
  name: "Metric", description: "A labeled factual value (include units in the value)", component: null,
  props: z.object({ key, label, value: label }),
});
const badgeDefinition = defineComponent({
  name: "Badge", description: "A short status label", component: null,
  props: z.object({ key, label: z.string().min(1).max(48), tone }),
});
const actionDefinition = defineComponent({
  name: "ActionButton", description: "User-pressed button for a host-approved action ID", component: null,
  props: z.object({ key, label, id: spatialIdSchema }),
});
const spatialActionDefinition = defineComponent({
  name: "SpatialAction", description: "User-pressed request for a host-approved move, resize, close, or pin action. Never execute it directly.", component: null,
  props: z.object({ key, label, id: spatialIdSchema, targetId: spatialIdSchema, operation: z.enum(["move", "resize", "close", "pin"]) }),
});
const imageDefinition = defineComponent({
  name: "Image", description: "Image from the host asset catalog, with alternative text. Asset IDs are never URLs.", component: null,
  props: z.object({ key, assetId, alt: label }),
});
const galleryDefinition = defineComponent({
  name: "ImageGallery", description: "Gallery of up to 6 host-authorized images", component: null,
  props: z.object({ key, assetIds: z.array(assetId).min(1).max(6), alt: label }),
});
const modelDefinition = defineComponent({
  name: "Model3D", description: "Host-authorized interactive 3D model asset", component: null,
  props: z.object({ key, assetId, label }),
});
const videoDefinition = defineComponent({
  name: "Video", description: "Host-authorized video asset; never autoplay", component: null,
  props: z.object({ key, assetId, label }),
});
const chartDefinition = defineComponent({
  name: "Chart", description: "Labeled finite numeric values; labels and values are same length", component: null,
  props: z.object({
    key, label, values: z.array(z.number().min(-1e12).max(1e12)).min(1).max(24),
    labels: z.array(z.string().min(1).max(64)).min(1).max(24),
  }),
});
const mapDefinition = defineComponent({
  name: "Map", description: "A host-authorized map, identified by catalog ID", component: null,
  props: z.object({ key, assetId, label }),
});
const volumeDefinition = defineComponent({
  name: "Volume", description: "A host-authorized volumetric scene asset", component: null,
  props: z.object({ key, assetId, label }),
});

const leaf = z.union([
  textDefinition.ref, metricDefinition.ref, badgeDefinition.ref, actionDefinition.ref,
  spatialActionDefinition.ref, imageDefinition.ref, galleryDefinition.ref, modelDefinition.ref,
  videoDefinition.ref, chartDefinition.ref, mapDefinition.ref, volumeDefinition.ref,
]);
const panelFields = z.object({ id: spatialIdSchema, title: label, anchor, ...dimension });
const panelDefinition = defineComponent({
  name: "SpatialPanel", description: "Panel with an explicit stable ID, anchor, and dimensions in meters. Host owns actual placement.", component: null,
  props: panelFields.extend({ children: z.array(leaf).max(MAX_SPATIAL_LEAVES) }),
});
const rootDefinition = defineComponent({
  name: "Root", description: "Up to 8 bounded spatial panels", component: null,
  props: z.object({ children: z.array(panelDefinition.ref).max(MAX_SPATIAL_PANELS) }),
});

export const spatialSchemaLibrary = createLibrary({
  root: "Root",
  components: [
    rootDefinition, panelDefinition, textDefinition, metricDefinition, badgeDefinition,
    actionDefinition, spatialActionDefinition, imageDefinition, galleryDefinition,
    modelDefinition, videoDefinition, chartDefinition, mapDefinition, volumeDefinition,
  ],
});

type Leaf<T extends string, S extends z.ZodType> = { type: T } & z.infer<S>;
export type SpatialLeaf =
  | Leaf<"Text", typeof textDefinition.props>
  | Leaf<"Metric", typeof metricDefinition.props>
  | Leaf<"Badge", typeof badgeDefinition.props>
  | Leaf<"ActionButton", typeof actionDefinition.props>
  | Leaf<"SpatialAction", typeof spatialActionDefinition.props>
  | Leaf<"Image", typeof imageDefinition.props>
  | Leaf<"ImageGallery", typeof galleryDefinition.props>
  | Leaf<"Model3D", typeof modelDefinition.props>
  | Leaf<"Video", typeof videoDefinition.props>
  | Leaf<"Chart", typeof chartDefinition.props>
  | Leaf<"Map", typeof mapDefinition.props>
  | Leaf<"Volume", typeof volumeDefinition.props>;

export type SpatialPanel = z.infer<typeof panelFields> & { children: SpatialLeaf[] };
export interface SpatialParseResult {
  panels: SpatialPanel[];
  /** True for structurally valid output so far; false for rejected input. */
  valid: boolean;
  /** True ONLY after the host marks the stream complete and the entire program validates. */
  complete: boolean;
  error?: string;
}
export interface SpatialPromptOptions {
  allowedAssetIds?: readonly string[];
  allowedActionIds?: readonly string[];
}

function approvedIds(ids: readonly string[] = [], max = 64): string[] {
  return [...new Set(ids.filter(id => spatialIdSchema.safeParse(id).success))].slice(0, max);
}

export function createSpatialPrompt(options: SpatialPromptOptions = {}): string {
  const assets = approvedIds(options.allowedAssetIds);
  const actions = approvedIds(options.allowedActionIds, 24);
  return spatialSchemaLibrary.prompt({
    toolCalls: false, bindings: false, builtinFunctions: false,
    additionalRules: [
      "Use only documented components; no executable code, dynamic props, queries, mutations, state declarations, or raw URLs.",
      "Write one unique lower-case symbol assignment per line, beginning with root = Root(...). Only component calls, references, arrays, JSON double-quoted strings and signed decimal numbers are accepted. No prose, comments, markdown, duplicate or unused declarations, operators or trailing commas.",
      "Use a unique panel id per Root and a unique leaf key within each panel. Keep these stable. Use only host-provided facts.",
      "Panel dimensions and distance are in meters. The host owns actual placement, assets, focus and actions.",
      assets.length
        ? "Asset IDs must be chosen from this host-approved catalog: " + assets.join(", ")
        : "Do not generate Image, ImageGallery, Model3D, Video, Map or Volume: no host-approved assets.",
      actions.length
        ? "ActionButton and SpatialAction may use only these host-approved IDs: " + actions.join(", ")
        : "Do not generate ActionButton or SpatialAction: no host-approved actions.",
      "Actions are proposals requiring a real user press after a completed response; never invoke actions through model output.",
      "Chart labels and values must have the same length. Video does not autoplay.",
    ],
    examples: ['root = Root([panel])\npanel = SpatialPanel("summary", "Summary", "world", 1.2, 0.8, 2, [Text("intro", "Here is the summary.")])'],
  });
}

/** Require host allowlisting plus a successful completed program. Never dispatch by parsing. */
export function isAllowedSpatialAction(id: unknown, allowed: readonly string[], complete: boolean): id is string {
  return complete && spatialIdSchema.safeParse(id).success && typeof id === "string" && allowed.includes(id);
}

function element(value: unknown): ElementNode | null {
  if (!value || typeof value !== "object") return null;
  const node = value as ElementNode;
  return node.type === "element" && node.props && node.hasDynamicProps === false ? node : null;
}

function parseLeaf(value: unknown): SpatialLeaf | null {
  const node = element(value);
  if (!node || node.partial) return null;
  const { typeName, props } = node;
  // Parse every component's final materialized props independently of the LLM prompt.
  switch (typeName) {
    case "Text": { const p = textDefinition.props.safeParse(props); return p.success ? {type: typeName, ...p.data} : null; }
    case "Metric": { const p = metricDefinition.props.safeParse(props); return p.success ? {type: typeName, ...p.data} : null; }
    case "Badge": { const p = badgeDefinition.props.safeParse(props); return p.success ? {type: typeName, ...p.data} : null; }
    case "ActionButton": { const p = actionDefinition.props.safeParse(props); return p.success ? {type: typeName, ...p.data} : null; }
    case "SpatialAction": { const p = spatialActionDefinition.props.safeParse(props); return p.success ? {type: typeName, ...p.data} : null; }
    case "Image": { const p = imageDefinition.props.safeParse(props); return p.success ? {type: typeName, ...p.data} : null; }
    case "ImageGallery": { const p = galleryDefinition.props.safeParse(props); return p.success && new Set(p.data.assetIds).size === p.data.assetIds.length ? {type: typeName, ...p.data} : null; }
    case "Model3D": { const p = modelDefinition.props.safeParse(props); return p.success ? {type: typeName, ...p.data} : null; }
    case "Video": { const p = videoDefinition.props.safeParse(props); return p.success ? {type: typeName, ...p.data} : null; }
    case "Chart": {
      const p = chartDefinition.props.safeParse(props);
      return p.success && p.data.values.length === p.data.labels.length ? {type: typeName, ...p.data} : null;
    }
    case "Map": { const p = mapDefinition.props.safeParse(props); return p.success ? {type: typeName, ...p.data} : null; }
    case "Volume": { const p = volumeDefinition.props.safeParse(props); return p.success ? {type: typeName, ...p.data} : null; }
    default: return null;
  }
}


// OpenUI's parser intentionally recovers from invalid syntax: it can ignore
// illegal characters, trailing prose, or earlier duplicate assignments. Our
// spatial action boundary needs fail-closed syntax before its tolerant parser.
// This bounded recognizer accepts only a small static subset, produces no AST
// and evaluates nothing. OpenUI still owns parsing, references, schemas and
// materialization. A trailing unfinished statement is held until complete.
const componentNames = new Set([
  "Root", "SpatialPanel", "Text", "Metric", "Badge", "ActionButton",
  "SpatialAction", "Image", "ImageGallery", "Model3D", "Video", "Chart", "Map", "Volume",
]);
const incompleteSource = Symbol("incomplete source");
const invalidSource = Symbol("invalid source");
const MAX_STATIC_DEPTH = 16;
const reservedNames = new Set(["null", "true", "false", "undefined"]);
interface StaticSource {
  prefix: string;
  incomplete: boolean;
}

function recognizeStaticSource(input: string): StaticSource | null {
  let cursor = 0;
  let completed = 0;
  const seen = new Set<string>();
  const peek = () => input[cursor];
  const end = () => cursor >= input.length;
  const isSpace = (c: string | undefined) => c === " " || c === "\t" || c === "\r" || c === "\n";
  function skipWhitespace() { while (isSpace(peek())) cursor++; }
  function skipInlineWhitespace() {
    while (peek() === " " || peek() === "\t" || peek() === "\r") cursor++;
  }
  function expect(c: string) {
    if (end()) throw incompleteSource;
    if (peek() !== c) throw invalidSource;
    cursor++;
  }
  function identifier() {
    if (end()) throw incompleteSource;
    const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(input.slice(cursor));
    if (!m) throw invalidSource;
    cursor += m[0].length;
    return m[0];
  }
  function stringLiteral() {
    expect('"');
    while (!end()) {
      const c = input[cursor++]!;
      if (c === '"') return;
      if (c === "\\") {
        if (end()) throw incompleteSource;
        const escaped = input[cursor++]!;
        if (escaped === "u") {
          for (let n = 0; n < 4; n++) {
            if (end()) throw incompleteSource;
            if (!/[0-9a-fA-F]/.test(input[cursor++]!)) throw invalidSource;
          }
        } else if (!'"\\/bfnrt'.includes(escaped)) {
          throw invalidSource;
        }
      } else if (c.charCodeAt(0) < 0x20) {
        throw invalidSource;
      }
    }
    throw incompleteSource;
  }
  function decimalLiteral() {
    if (peek() === "-") cursor++;
    if (end()) throw incompleteSource;
    if (peek() === "0") {
      cursor++;
      if (/^[0-9]$/.test(peek() ?? "")) throw invalidSource;
    } else {
      if (!/^[1-9]$/.test(peek() ?? "")) throw invalidSource;
      while (/^[0-9]$/.test(peek() ?? "")) cursor++;
    }
    if (peek() === ".") {
      cursor++;
      if (end()) throw incompleteSource;
      if (!/^[0-9]$/.test(peek() ?? "")) throw invalidSource;
      while (/^[0-9]$/.test(peek() ?? "")) cursor++;
    }
  }
  function list(close: ")" | "]", level: number) {
    if (level > MAX_STATIC_DEPTH) throw invalidSource;
    skipWhitespace();
    if (peek() === close) {
      cursor++;
      return;
    }
    for (;;) {
      value(level);
      skipWhitespace();
      if (peek() === close) {
        cursor++;
        return;
      }
      expect(",");
      skipWhitespace();
    }
  }
  function call(name: string, level: number) {
    if (!componentNames.has(name) || level > MAX_STATIC_DEPTH) throw invalidSource;
    expect("(");
    list(")", level + 1);
  }
  function value(level: number) {
    if (level > MAX_STATIC_DEPTH) throw invalidSource;
    skipWhitespace();
    if (end()) throw incompleteSource;
    const c = peek();
    if (c === '"') { stringLiteral(); return; }
    if (c === "-" || /^[0-9]$/.test(c ?? "")) { decimalLiteral(); return; }
    if (c === "[") { cursor++; list("]", level + 1); return; }
    const name = identifier();
    skipWhitespace();
    if (peek() === "(") {
      if (name === "Root") throw invalidSource;
      call(name, level + 1);
    } else if (reservedNames.has(name) || !/^[a-z][A-Za-z0-9_]*$/.test(name)) {
      if (end()) throw incompleteSource;
      throw invalidSource;
    }
  }

  try {
    skipWhitespace();
    while (!end()) {
      const symbol = identifier();
      if (reservedNames.has(symbol) || !/^[a-z][A-Za-z0-9_]*$/.test(symbol)) throw invalidSource;
      skipInlineWhitespace();
      expect("=");
      if (seen.has(symbol)) throw invalidSource;
      seen.add(symbol);
      if (seen.size > MAX_SPATIAL_STATEMENTS) throw invalidSource;
      skipWhitespace();
      const component = identifier();
      skipWhitespace();
      if (end()) throw incompleteSource;
      if ((symbol === "root") !== (component === "Root")) throw invalidSource;
      call(component, 1);
      skipInlineWhitespace();
      // A top-level statement must end at a newline or end of input.
      if (!end() && peek() !== "\n") throw invalidSource;
      completed = cursor;
      skipWhitespace();
    }
    return { prefix: input.slice(0, completed), incomplete: false };
  } catch (error) {
    if (error !== incompleteSource) return null;
    return { prefix: input.slice(0, completed), incomplete: true };
  }
}

function failure(error = "This spatial response could not be displayed."): SpatialParseResult {
  return { panels: [], valid: false, complete: false, error };
}

/**
 * Materialize only schema-validated DTOs. During streaming, unresolved or partial
 * leaves stay absent and resolved stable panels may render. A rejected complete
 * program produces no renderable panels and can never enable actions.
 */
function materialize(result: ParseResult, isStreaming: boolean, allowedTargetPanelIds: readonly string[]): SpatialParseResult {
  if (result.rootExpression || result.queryStatements.length || result.mutationStatements.length ||
      Object.keys(result.stateDeclarations).length || result.meta.statementCount > MAX_SPATIAL_STATEMENTS) {
    return failure();
  }
  if (result.meta.errors.length || (!isStreaming && (result.meta.incomplete || result.meta.unresolved.length || result.meta.orphaned.length))) return failure();
  if (!result.root) return isStreaming ? { panels: [], valid: true, complete: false } : failure();
  const root = element(result.root);
  if (!root || root.typeName !== "Root" || (!isStreaming && root.partial)) return failure();
  if (!Array.isArray(root.props.children) || root.props.children.length > MAX_SPATIAL_PANELS) {
    // Incomplete root declarations often have no children yet.
    return isStreaming && root.partial && root.props.children === undefined
      ? { panels: [], valid: true, complete: false }
      : failure();
  }
  const panels: SpatialPanel[] = [];
  const panelIds = new Set<string>();
  for (const value of root.props.children) {
    const node = element(value);
    if (!node || node.typeName !== "SpatialPanel" || (!isStreaming && node.partial)) {
      if (isStreaming) continue;
      return failure();
    }
    const panel = panelFields.safeParse(node.props);
    if (!panel.success) {
      if (isStreaming && node.partial) continue;
      return failure();
    }
    if (panelIds.has(panel.data.id)) return failure();
    panelIds.add(panel.data.id);
    if (!Array.isArray(node.props.children) && !(isStreaming && node.partial)) return failure();
    const leaves = Array.isArray(node.props.children) ? node.props.children : [];
    if (leaves.length > MAX_SPATIAL_LEAVES) return failure();
    const children: SpatialLeaf[] = [];
    const leafKeys = new Set<string>();
    for (const raw of leaves) {
      const child = parseLeaf(raw);
      if (!child) {
        if (isStreaming) continue;
        return failure();
      }
      if (leafKeys.has(child.key)) return failure();
      leafKeys.add(child.key);
      children.push(child);
    }
    panels.push({ ...panel.data, children });
  }
  const authorizedTargetIds = new Set(allowedTargetPanelIds.filter(id => spatialIdSchema.safeParse(id).success));
  for (const panel of panels) {
    const hasTarget = (child: SpatialLeaf) => child.type !== "SpatialAction" || panelIds.has(child.targetId) || authorizedTargetIds.has(child.targetId);
    if (!isStreaming && !panel.children.every(hasTarget)) return failure();
    // Never present an action proposal for a missing target during streaming.
    panel.children = panel.children.filter(hasTarget);
  }
  return { panels, valid: true, complete: !isStreaming };
}

/** Accept the entire accumulated response, not merely its most recent chunk. */
export function parseSpatialResponse(response: string, isStreaming: boolean, allowedTargetPanelIds: readonly string[] = []): SpatialParseResult {
  if (response.length > MAX_SPATIAL_RESPONSE_CHARS) return failure("Spatial response exceeds the supported size.");
  if (!response.trim()) return isStreaming ? { panels: [], valid: true, complete: false } : failure();
  try {
    const recognized = recognizeStaticSource(response);
    if (!recognized || (!isStreaming && recognized.incomplete)) return failure();
    if (!recognized.prefix.trim()) return isStreaming ? { panels: [], valid: true, complete: false } : failure();
    return materialize(createParser(spatialSchemaLibrary.toJSONSchema(), "Root").parse(recognized.prefix), isStreaming, allowedTargetPanelIds);
  } catch {
    return failure();
  }
}
