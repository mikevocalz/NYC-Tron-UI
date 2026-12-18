import { createLibrary, createParser, defineComponent, type ElementNode } from "@openuidev/lang-core";
import { z } from "zod/v4";

export const MAX_RESPONSE_CHARS = 32_768;
export const MAX_STATEMENTS = 96;
export const actionIdSchema = z.string().regex(/^[a-z][a-z0-9-]{0,63}$/);
const shortText = z.string().min(1).max(160);
const bodyText = z.string().min(1).max(2_000);

// These definitions are the contract shared by the server and React renderers.
// No component, React Native module, provider SDK, or tool execution on the server.
export const textDefinition = defineComponent({
  name: "Text", description: "Plain explanatory text", component: null,
  props: z.object({ text: bodyText }),
});
export const metricDefinition = defineComponent({
  name: "Metric", description: "A labeled factual value (include units in the value)", component: null,
  props: z.object({ label: shortText, value: shortText }),
});
export const badgeDefinition = defineComponent({
  name: "Badge", description: "A short status label", component: null,
  props: z.object({ label: z.string().min(1).max(48), tone: z.enum(["neutral", "info", "success", "danger", "accent"]) }),
});
export const actionDefinition = defineComponent({
  name: "ActionButton", description: "An explicit user-pressed button for a host-approved action ID, never a URL or command", component: null,
  props: z.object({ label: shortText, id: actionIdSchema }),
});
const leaf = z.union([textDefinition.ref, metricDefinition.ref, badgeDefinition.ref, actionDefinition.ref]);
export const cardDefinition = defineComponent({
  name: "Card", description: "A titled card grouping related content", component: null,
  props: z.object({ title: shortText, children: z.array(leaf).max(16) }),
});
export const rootDefinition = defineComponent({
  name: "Root", description: "The root vertical response, containing text, cards, metrics, status and approved buttons", component: null,
  props: z.object({ children: z.array(z.union([cardDefinition.ref, leaf])).max(24) }),
});
export const tronSchemaLibrary = createLibrary({
  root: "Root",
  components: [textDefinition, metricDefinition, badgeDefinition, actionDefinition, cardDefinition, rootDefinition],
});

export function createTronPrompt(allowedActionIds: readonly string[] = []): string {
  const ids = [...new Set(allowedActionIds.filter((id) => actionIdSchema.safeParse(id).success))].slice(0, 24);
  return tronSchemaLibrary.prompt({
    toolCalls: false, bindings: false, builtinFunctions: false,
    additionalRules: [
      "Use only the documented components. Never emit tool calls, mutations, reactive variables, URLs as actions or executable code.",
      "Use factual values given by the host. Keep each card short and relevant.",
      ids.length ? "ActionButton may use only these host-approved IDs: " + ids.join(", ") : "Do not generate ActionButton: no host actions are available.",
    ],
    examples: ['root = Root([Text("Your summary"), Metric("Completed", "3 tasks")])'],
  });
}

export function isAllowedAction(id: unknown, allowed: readonly string[], streaming: boolean): id is string {
  return !streaming && actionIdSchema.safeParse(id).success && typeof id === "string" && allowed.includes(id);
}

// Upstream validates argument types; enforce our bounded Zod constraints on the
// actual resolved tree as well (JSON Schema parsing does not enforce every refinement).
function validateNode(value: unknown, depth = 0): boolean {
  if (depth > 2 || !value || typeof value !== "object") return false;
  const node = value as ElementNode;
  if (node.type !== "element" || node.partial || node.hasDynamicProps || !node.props) return false;
  const props = node.props;
  switch (node.typeName) {
    case "Text": return textDefinition.props.safeParse(props).success;
    case "Metric": return metricDefinition.props.safeParse(props).success;
    case "Badge": return badgeDefinition.props.safeParse(props).success;
    case "ActionButton": return actionDefinition.props.safeParse(props).success;
    case "Root":
    case "Card": {
      if (node.typeName === "Root" && depth !== 0) return false;
      if (node.typeName === "Card" && (depth !== 1 || !shortText.safeParse(props.title).success)) return false;
      return Array.isArray(props.children) &&
        props.children.length <= (node.typeName === "Root" ? 24 : 16) &&
        props.children.every((child: unknown) => validateNode(child, depth + 1));
    }
    default: return false;
  }
}

/** Completed programs that cannot be validated stay noninteractive. */
export function isValidCompletedResponse(response: string): boolean {
  if (!response.trim() || response.length > MAX_RESPONSE_CHARS) return false;
  try {
    const result = createParser(tronSchemaLibrary.toJSONSchema(), "Root").parse(response);
    return result.root?.typeName === "Root" && !result.meta.incomplete &&
      result.meta.statementCount <= MAX_STATEMENTS && !result.meta.unresolved.length &&
      !result.meta.errors.length && !result.queryStatements.length && !result.mutationStatements.length &&
      !Object.keys(result.stateDeclarations).length && validateNode(result.root);
  } catch {
    return false;
  }
}
