import { streamText, isStepCount, tool, type LanguageModel, type ModelMessage, type ToolExecutionOptions, type ToolSet } from "ai";
import { z } from "zod/v4";
import { createSpatialPrompt, MAX_SPATIAL_RESPONSE_CHARS, parseSpatialResponse, spatialIdSchema } from "@nyc-tron/openui-spatial/schema";
import type { SpatialStreamEvent } from "@nyc-tron/openui-spatial/session";
import { ProgramDecoder } from "./program-decoder.ts";

const UI_TOOL = "emitSpatialUI";
const MAX_STEPS = 4;
const MAX_READ_CALLS = 16;
const MAX_UI_EMISSIONS = 192;
const MAX_DIALOGUE_CHARS = 8_192;
const MAX_OUTPUT_TOKENS = 8_192;
const TIMEOUT_MS = 60_000;
const programSchema = z.strictObject({ program: z.string().min(1).max(MAX_SPATIAL_RESPONSE_CHARS) });

export interface SpatialAITurnOptions {
  /** Generate a fresh server-authorized identifier for each request. */
  turnId: string;
  /** Host-selected model or gateway ID. Never accept this from an untrusted client. */
  model: LanguageModel;
  /** Host-authenticated conversation and selected-panel context. */
  messages: readonly ModelMessage[];
  allowedAssetIds?: readonly string[];
  allowedActionIds?: readonly string[];
  allowedTargetPanelIds?: readonly string[];
  /** Additional trusted assistant instructions (not raw user text). */
  system?: string;
  /** App-approved ordinary function tools that only retrieve authorized data.
   * The app must enforce ownership/authorization at execution and honor the tool abort signal.
   * No write, scene mutation, dynamic/provider tool or untrusted client definitions. */
  readOnlyTools?: ToolSet;
  signal?: AbortSignal;
}

function trustedIds(ids: readonly string[] = [], max = 64): string[] {
  return [...new Set(ids.filter(id => spatialIdSchema.safeParse(id).success))].slice(0, max);
}

function validateProgram(
  program: string, streaming: boolean, assets: Set<string>, actions: Set<string>, targets: readonly string[],
): void {
  const parsed = parseSpatialResponse(program, streaming, targets);
  if (!parsed.valid || (!streaming && !parsed.complete)) throw new Error("Invalid spatial program");
  for (const panel of parsed.panels) {
    for (const leaf of panel.children) {
      if (leaf.type === "ImageGallery" && leaf.assetIds.some(id => !assets.has(id))) throw new Error("Unauthorized spatial asset");
      if ("assetId" in leaf && !assets.has(leaf.assetId)) throw new Error("Unauthorized spatial asset");
      if ((leaf.type === "ActionButton" || leaf.type === "SpatialAction") && !actions.has(leaf.id)) throw new Error("Unauthorized spatial action");
    }
  }
}

function makeTools(readOnly: ToolSet = {}): ToolSet {
  const tools: ToolSet = {
    // Intentionally no execute. The call proposes one program and ends the tool
    // loop without triggering a server or native scene mutation.
    [UI_TOOL]: tool({
      description: "Present one spatial UI program using the supplied OpenUI grammar and authorized catalog. This is a display proposal, not an action. Speak to the user in ordinary text before this optional final tool call.",
      inputSchema: programSchema,
    }),
  };
  const entries = Object.entries(readOnly);
  const readCalls = new Set<string>();
  if (entries.length > 16) throw new Error("Too many read-only tools");
  for (const [name, definition] of entries) {
    if (!/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(name) || Object.hasOwn(tools, name) || name in Object.prototype ||
        (definition.type !== undefined && definition.type !== "function") || typeof definition.execute !== "function" ||
        definition.onInputStart || definition.onInputDelta || definition.onInputAvailable || definition.needsApproval) {
      throw new Error("Unsupported read-only tool");
    }
    const execute = definition.execute;
    tools[name] = {
      ...definition,
      execute(input: unknown, context: ToolExecutionOptions<unknown>) {
        if (context.abortSignal?.aborted || readCalls.size >= MAX_READ_CALLS || readCalls.has(context.toolCallId)) {
          throw new Error("Read-only tool budget exceeded");
        }
        readCalls.add(context.toolCallId);
        return execute(input as never, context);
      },
    };
  }
  return tools;
}

/**
 * Runs at the authenticated server boundary; output is the existing ordered
 * SpatialStreamEvent protocol. Dialogue deltas are independent of the UI
 * argument stream. The program is released progressively at complete line
 * boundaries and the final JSON argument is cross-checked before completion.
 */
export async function* streamSpatialTurn(options: SpatialAITurnOptions): AsyncGenerator<SpatialStreamEvent> {
  const { turnId } = options;
  if (!spatialIdSchema.safeParse(turnId).success) throw new Error("Invalid spatial turn ID");
  const assetIds = trustedIds(options.allowedAssetIds);
  const actionIds = trustedIds(options.allowedActionIds, 24);
  const targetIds = trustedIds(options.allowedTargetPanelIds);
  const assets = new Set(assetIds);
  const actions = new Set(actionIds);
  const controller = new AbortController();
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  const signal = AbortSignal.any([controller.signal, timeout, ...(options.signal ? [options.signal] : [])]);
  const cancelled = () => options.signal?.aborted === true;
  let sequence = 0;
  let emitted = 0;
  let uiEmissions = 0;
  let dialogueLength = 0;
  let decoder: ProgramDecoder | undefined;
  let activeToolId: string | undefined;
  let confirmed = false;
  let finished = false;
  const terminal = (type: "turn.finish" | "turn.error" | "turn.cancel"): SpatialStreamEvent => ({ type, turnId, sequence: ++sequence });
  const uiDelta = (program: string): SpatialStreamEvent | undefined => {
    const delta = program.slice(emitted);
    if (delta.length === 0) return undefined;
    if (++uiEmissions > MAX_UI_EMISSIONS) throw new Error("Too many spatial UI chunks");
    emitted = program.length;
    return { type: "ui.delta", turnId, sequence: ++sequence, delta };
  };

  try {
    yield { type: "turn.start", turnId, allowedTargetPanelIds: targetIds };
    if (cancelled()) { yield terminal("turn.cancel"); return; }
    const tools = makeTools(options.readOnlyTools);
    const instructions = [
      options.system,
      "Speak naturally in ordinary text; do not put OpenUI code, tool argument JSON, or internal reasoning into dialogue. If the user needs spatial content, optionally call emitSpatialUI exactly once, after any necessary read-only data retrieval. One program per turn; tools never execute scene commands.",
      createSpatialPrompt({ allowedAssetIds: assetIds, allowedActionIds: actionIds }),
      "External target panel IDs from the current session: " + (targetIds.join(", ") || "none"),
    ].filter(Boolean).join("\n\n");
    const result = streamText({
      model: options.model, messages: [...options.messages], instructions, tools,
      abortSignal: signal, stopWhen: isStepCount(MAX_STEPS), maxOutputTokens: MAX_OUTPUT_TOKENS, maxRetries: 0,
      // Provider details may include credentials or private request content.
      onError: () => {},
    });

    for await (const part of result.stream) {
      if (signal.aborted) { yield terminal(cancelled() ? "turn.cancel" : "turn.error"); return; }
      if (finished) throw new Error("Unexpected event after finish");
      if (part.type === "text-delta") {
        dialogueLength += part.text.length;
        if (dialogueLength > MAX_DIALOGUE_CHARS) throw new Error("Dialogue size limit exceeded");
        if (part.text.length) yield { type: "dialogue.delta", turnId, sequence: ++sequence, delta: part.text };
      } else if (part.type === "tool-input-start" && part.toolName === UI_TOOL) {
        if (activeToolId !== undefined || confirmed || part.providerExecuted || part.inputEncoding === "text") throw new Error("Unsupported spatial tool stream");
        activeToolId = part.id;
        decoder = new ProgramDecoder(MAX_SPATIAL_RESPONSE_CHARS);
      } else if (part.type === "tool-input-delta" && part.id === activeToolId) {
        if (!decoder || confirmed) throw new Error("Unexpected tool input");
        decoder.push(part.delta);
        // Check the most recent completed line, not every token; parsing cost is
        // bounded by the schema's statement cap. An unfinished line stays buffered.
        const completeLength = decoder.program.lastIndexOf("\n") + 1;
        if (completeLength > emitted) {
          const prefix = decoder.program.slice(0, completeLength);
          validateProgram(prefix, true, assets, actions, targetIds);
          const event = uiDelta(prefix);
          if (event) yield event;
        }
      } else if (part.type === "tool-call") {
        if (part.invalid || part.providerExecuted || !Object.hasOwn(tools, part.toolName)) throw new Error("Invalid or unavailable tool");
        if (part.toolName === UI_TOOL) {
          if (confirmed || (activeToolId !== undefined && part.toolCallId !== activeToolId)) throw new Error("Only one spatial program per turn");
          const input = programSchema.parse(part.input);
          if (decoder && !decoder.empty && (!decoder.complete || decoder.program !== input.program)) throw new Error("Incomplete or inconsistent tool input");
          validateProgram(input.program, false, assets, actions, targetIds);
          confirmed = true;
          const event = uiDelta(input.program);
          if (event) yield event;
        }
      } else if (part.type === "abort") {
        yield terminal(cancelled() ? "turn.cancel" : "turn.error");
        return;
      } else if (part.type === "error" || part.type === "tool-error" || part.type === "tool-output-denied" || part.type === "tool-approval-request" || part.type === "reset-step") {
        throw new Error("The AI turn could not finish");
      } else if (part.type === "finish") {
        if (finished || (activeToolId !== undefined && !confirmed) ||
            (part.finishReason !== "stop" && !(part.finishReason === "tool-calls" && confirmed && part.stoppedBy === "tool-without-execute"))) {
          throw new Error("The AI turn could not finish");
        }
        finished = true;
      }
    }
    yield terminal(cancelled() ? "turn.cancel" : timeout.aborted || !finished ? "turn.error" : "turn.finish");
  } catch {
    yield terminal(cancelled() ? "turn.cancel" : "turn.error");
  } finally {
    controller.abort();
  }
}

/**
 * Framework-neutral authenticated route response. The host supplies the request's
 * abort signal and verified turn options. Pull reads exactly one ordered event;
 * a closed/cancelled response aborts the provider and releases the generator.
 */
export function createSpatialTurnResponse(options: SpatialAITurnOptions): Response {
  if (!spatialIdSchema.safeParse(options.turnId).success) throw new Error("Invalid spatial turn ID");
  const abort = new AbortController();
  const signal = options.signal ? AbortSignal.any([options.signal, abort.signal]) : abort.signal;
  const iterator = streamSpatialTurn({ ...options, signal });
  const encoder = new TextEncoder();
  let closed = false;
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { done, value } = await iterator.next();
        if (closed) return;
        if (done) { closed = true; controller.close(); abort.abort(); }
        else controller.enqueue(encoder.encode(JSON.stringify(value) + "\n"));
      } catch {
        if (closed) return;
        closed = true;
        abort.abort();
        controller.error(new Error("Spatial event stream failed"));
      }
    },
    async cancel() {
      closed = true;
      abort.abort();
      try { await iterator.return(undefined); } catch { /* Already closed. */ }
    },
  }, { highWaterMark: 0 });
  return new Response(body, { headers: {
    "Content-Type": "application/x-ndjson; charset=utf-8",
    "Cache-Control": "no-store, no-transform",
    "X-Accel-Buffering": "no",
  } });
}
