import type { PanePlan } from "@nyc-tron/core/pane-plan";

export interface Presentation {
  behavior: "tile" | "overlay" | "displace";
  rtl: boolean;
  hasSidebar: boolean;
  supplementaryMinimum?: number;
  inspectorMinimum?: number;
  primaryBackground?: "default" | "none" | "sidebar";
}

/** Only adjust a contiguous region. Never expand any rectangle across a fold. */
export function presentSplit(
  plan: PanePlan,
  options: Presentation,
  minimum: number,
): PanePlan {
  let { detail, master, inspector } = plan;
  const { behavior, rtl, hasSidebar, inspectorMinimum } = options;
  const main = detail.rect;
  if (plan.arrangement === "side-by-side" && behavior !== "tile") {
    const region = {
      ...main,
      x: Math.min(master.rect.x, main.x),
      width: main.width + master.rect.width,
    };
    if (behavior === "overlay") {
      master = { ...master, placement: "overlay" };
      detail = { rect: region };
    } else {
      // The host clips the displaced trailing edge. Never displace into a second region.
      if (plan.regions.length === 1)
        detail = {
          rect: {
            ...region,
            x: main.x < master.rect.x ? main.x - master.rect.width : main.x,
          },
        };
    }
  }
  if (inspector.placement !== "closed") {
    const edge = rtl ? "left" : "right";
    const room = main.width - minimum;
    const sheet =
      (plan.arrangement === "single" && hasSidebar) ||
      master.placement === "overlay" ||
      room < (inspectorMinimum ?? inspector.rect.width);
    if (sheet) {
      inspector = {
        edge,
        placement: "contained-sheet",
        rect: master.placement === "overlay" ? detail.rect : main,
      };
    } else {
      const width = Math.min(room, inspector.rect.width);
      inspector = {
        edge,
        placement: "overlay",
        rect: { ...main, width, x: rtl ? main.x : main.x + main.width - width },
      };
      detail = {
        rect: {
          ...main,
          width: main.width - width,
          x: main.x + (rtl ? width : 0),
        },
      };
    }
  }
  return { ...plan, master, detail, inspector };
}
