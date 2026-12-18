import { Children, isValidElement, useRef, type ReactNode } from "react";
import {
  AdaptivePaneHost,
  type AdaptivePaneHostProps,
} from "./AdaptivePaneHost.tsx";

export interface AdaptiveSplitViewColumnProps {
  readonly children?: ReactNode;
  readonly minWidth?: number;
  readonly preferredWidth?: number;
  readonly minHeight?: number;
}
export interface AdaptiveSplitViewProps extends Omit<
  AdaptivePaneHostProps,
  | "master"
  | "detail"
  | "masterConfig"
  | "detailConfig"
  | "inspector"
  | "inspectorConfig"
  | "masterOpenOnCompact"
  | "compactPrimary"
  | "inspectorOpen"
  | "onDismissMaster"
> {
  readonly children: ReactNode;
  /** Render the router's Slot here, or supply inline AdaptiveSplitView.Content children. */
  readonly detail?: ReactNode;
  readonly topColumnForCollapsing?: "primary" | "supplementary" | "secondary";
  readonly showInspector?: boolean;
  readonly onCollapse?: () => void;
  readonly onExpand?: () => void;
}

function Column(_props: AdaptiveSplitViewColumnProps) {
  return null;
}
function Content(_props: AdaptiveSplitViewColumnProps) {
  return null;
}
function Inspector(_props: AdaptiveSplitViewColumnProps) {
  return null;
}

function columnSize({
  minWidth = 280,
  preferredWidth = 320,
  minHeight,
}: AdaptiveSplitViewColumnProps) {
  return { present: true, minWidth, preferredWidth, minHeight };
}

function SplitRoot({
  children,
  detail,
  topColumnForCollapsing,
  showInspector,
  onCollapse,
  onExpand,
  onPlanChange,
  style,
  ...host
}: AdaptiveSplitViewProps) {
  const previous = useRef<boolean | undefined>(undefined);
  const columns: AdaptiveSplitViewColumnProps[] = [];
  let content: AdaptiveSplitViewColumnProps | undefined;
  let inspector: AdaptiveSplitViewColumnProps | undefined;
  Children.forEach(children, (child) => {
    if (child == null) return;
    if (isValidElement<AdaptiveSplitViewColumnProps>(child)) {
      if (child.type === Column && columns.length < 2) {
        columns.push(child.props);
        return;
      }
      if (child.type === Content && !content) {
        content = child.props;
        return;
      }
      if (child.type === Inspector && !inspector) {
        inspector = child.props;
        return;
      }
    }
    throw new Error(
      "AdaptiveSplitView expects one or two Columns, one Content and an optional Inspector",
    );
  });
  const [primary, supplementary] = columns;
  if (!primary) throw new Error("AdaptiveSplitView requires a primary Column");
  const scene = detail === undefined ? content?.children : detail;
  const empty = scene == null || scene === false;
  const focus = topColumnForCollapsing ?? "secondary";
  const size = {
    minWidth: content?.minWidth ?? 360,
    minHeight: content?.minHeight,
  };
  // The outer planner already excludes hinges. The nested host measures only
  // its allocated, contiguous region and must never subtract those features twice.
  const secondary = supplementary ? (
    <AdaptivePaneHost
      style={{ flex: 1 }}
      isRTL={host.isRTL}
      master={supplementary.children}
      masterConfig={columnSize(supplementary)}
      detail={scene}
      detailConfig={size}
      compactPrimary={empty || focus === "supplementary"}
    />
  ) : (
    scene
  );
  return (
    <AdaptivePaneHost
      {...host}
      style={[{ flex: 1 }, style]}
      master={primary.children}
      detail={secondary}
      masterConfig={{
        ...columnSize(primary),
        present: Boolean(supplementary) || !empty,
      }}
      compactPrimary={focus === "primary" || (empty && !supplementary)}
      detailConfig={size}
      inspector={inspector?.children}
      inspectorOpen={showInspector}
      inspectorConfig={inspector && columnSize(inspector)}
      onPlanChange={(plan) => {
        const collapsed = plan.arrangement === "single";
        if (previous.current !== undefined && previous.current !== collapsed) {
          if (collapsed) onCollapse?.();
          else onExpand?.();
        }
        previous.current = collapsed;
        onPlanChange?.(plan);
      }}
    />
  );
}

/** Controlled, route-independent adaptive columns for React Native and web. */
export const AdaptiveSplitView = Object.assign(SplitRoot, {
  Column,
  Content,
  Inspector,
});
