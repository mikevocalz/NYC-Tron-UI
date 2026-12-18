import { Component, type ReactNode } from "react";
import { View } from "react-native";
import { Renderer } from "@openuidev/react-lang";
import { ErrorMessage } from "@nyc-tron/ui/components/feedback/ErrorMessage";
import { LoadingSkeleton } from "@nyc-tron/ui/components/feedback/LoadingSkeleton";
import { ActionContext } from "./action-context.ts";
import { tronLibrary } from "./library.tsx";
import { isValidCompletedResponse, MAX_RESPONSE_CHARS } from "./schema.ts";

export interface StreamingResponseProps {
  /** Accumulated OpenUI Lang text from the host transport (not the most recent chunk). */
  response: string;
  /** The host owns the request lifecycle; cancellation must discard incomplete messages. */
  isStreaming: boolean;
  allowedActionIds?: readonly string[];
  onAction?: (id: string) => void;
}

// React error boundaries are class-state driven; chat/product state stays in the host.
class ResponseBoundary extends Component<{ response: string; children: ReactNode }, { response: string; failed: boolean }> {
  state = { response: this.props.response, failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  static getDerivedStateFromProps(props: { response: string }, state: { response: string }) {
    return props.response !== state.response ? { response: props.response, failed: false } : null;
  }
  render() {
    return this.state.failed ? <ErrorMessage message="This response could not be displayed." /> : this.props.children;
  }
}

export function StreamingResponse({ response, isStreaming, allowedActionIds = [], onAction }: StreamingResponseProps) {
  if (response.length > MAX_RESPONSE_CHARS) return <ErrorMessage message="Response exceeds the supported size." />;
  if (!response.trim() && isStreaming) return <View accessible accessibilityRole="progressbar" accessibilityLabel="Generating response"><LoadingSkeleton variant="line" count={3} /></View>;
  if (!isStreaming && !isValidCompletedResponse(response)) return <ErrorMessage message="This response could not be displayed." />;
  return (
    <ResponseBoundary response={response}>
      <ActionContext.Provider value={{ streaming: isStreaming, allowedActionIds, onAction }}>
      <Renderer
        response={response}
        library={tronLibrary}
        isStreaming={isStreaming}
        toolProvider={null}
        publishObservability={false}
      />
      </ActionContext.Provider>
    </ResponseBoundary>
  );
}
