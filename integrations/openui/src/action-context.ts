import { createContext } from "react";
export interface ActionContextValue {
  readonly streaming: boolean;
  readonly allowedActionIds: readonly string[];
  readonly onAction?: (id: string) => void;
}
export const ActionContext = createContext<ActionContextValue>({ streaming: true, allowedActionIds: [] });
