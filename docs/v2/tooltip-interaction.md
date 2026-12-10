# Tooltip interaction

A tooltip adds optional guidance such as a keyboard shortcut or the effect of an icon-only action. Keep essential instructions visible in the interface. The tooltip is not itself a control and should never contain links or buttons.

## Web behavior

A focus or pointer entry starts the display delay. The tooltip stays visible when the pointer moves from the control to the bubble or when the control still has focus. Escape dismisses the tooltip without moving focus. Leaving before the delay cancels it. A disabled tooltip does not modify the anchor's descriptions.

While visible, the tooltip appends its ID after the anchor's existing description references. It restores the exact authored props when it disappears. Use a single focusable child that forwards the description props to its rendered host.

The gap between anchor and bubble is part of the hover area. Browsers with the Popover API paint the bubble above sibling stacking contexts without moving it out of the tooltip's DOM subtree. Browsers without it use the inline position, which can be clipped by a stacking or overflow boundary. The bubble keeps the existing raised surface, border, radius and text tokens. The change adds no motion and does not move the control.

Android keeps its Compose TooltipBox. iOS keeps its accessibility hint instead of drawing a touch tooltip. Existing app hints remain intact when the tooltip is disabled.

The hover bridge and Escape behavior follow the WCAG requirement for content shown on hover or focus. The bubble never takes focus. [WCAG 1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html) · [WAI-ARIA Tooltip Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/)

## Checks

The 36-case Expo controls Chromium suite passed, including pointer transfer over sibling text, the inline fallback, description retention, Escape inside a modal, and disabled and pending states. Build and typecheck passed. The native tests assert props passed to mocked iOS and Android hosts. They do not establish device rendering, screen-reader speech, or viewport behavior in other browsers.
