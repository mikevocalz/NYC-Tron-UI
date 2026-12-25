// Plan -> what each pane shows. The rules moved to @nyc-tron/core/pane-plan so
// this host and @nyc-tron/panes AdaptivePaneHost share one implementation;
// this subpath re-exports them unchanged.
export {
  describePaneLayout,
  type PaneId, type PaneLayer, type PaneLayout, type DescribePaneLayoutOptions,
} from "@nyc-tron/core/pane-plan";
