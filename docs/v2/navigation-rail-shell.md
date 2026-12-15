# NavigationRail and NavigationShell

Use the shared rail for tabs in a contained workspace. The app still chooses the native shell for the device and the router still owns route selection. Ordinary phones use bottom tabs. Verified native foldables, tablets and headsets keep their rail on the physical right. The web app shell keeps its header and compact bottom tabs.

## Consumer case

DVNT uses the rail in a workspace where a narrow pane can need a different navigation width than the app window. A collapsed destination without an icon still needs a visible target. Keyboard users need to find several destinations before changing the active view, and people reading right-to-left need the pane and rail to respect their locale without moving the rail across a fold. The Kitchen Sink examples use the same public rail and shell exports.

## Shipped references

| Component | Reference | Pattern used |
| --- | --- | --- |
| NavigationRail | [VS Code Activity Bar](https://code.visualstudio.com/docs/editing/getting-started/userinterface) | The narrow rail reserves a distinct target for each view. Icon-first is a density choice, not a reason to hide a destination. |
| NavigationRail | [Microsoft Teams app bar](https://learn.microsoft.com/en-us/microsoftteams/teams-app-setup-policies) | The app supplies the destination list and its order. The component does not invent destinations. |
| NavigationRail | [Firefox sidebar](https://support.mozilla.org/en-US/kb/use-sidebar-access-tools-and-vertical-tabs) | The compact presentation keeps its labels available to assistive technology. |
| NavigationShell | [VS Code Primary Side Bar](https://code.visualstudio.com/docs/editing/getting-started/userinterface) | Decide which physical edge hosts navigation without changing the workspace contents. |
| NavigationShell | [Firefox sidebar placement](https://support.mozilla.org/en-US/kb/use-firefox-sidebar-access-bookmarks-history-synced) | Allow left and right placement as a shell decision. |
| NavigationShell | [Android Studio Android view](https://developer.android.com/studio/intro) | Keep the navigation view and the workspace it controls in separate regions. |

These are manual references. Mobbin search was unavailable.

## Layout and styling

```tsx
import { NavigationRail, NavigationShell } from "@nyc-tron/ui/components/NavigationRail";

<NavigationShell
  edge="right"
  rail={
    <NavigationRail
      accessibilityLabel="Workspace sections"
      items={[
        { id: "overview", label: "Overview" },
        { id: "reports", label: "Reports" },
      ]}
      selectedId={section}
      onSelectionChange={selectSection}
      collapsed={compact}
      style={{ width: measuredRailWidth }}
    />
  }
>
  {workspace}
</NavigationShell>
```

The shell owns physical placement and passes the edge and direction to its rail. Native rails resolve the inward separator using logical start/end widths, so the platform’s left/right swapping cannot flip it. Standalone rails may set `edge`; without one, they keep the left-edge recipe. Set `style.direction` on a standalone native rail when it sits in a locally overridden locale. Omit `isRTL` to inherit the web container direction or native locale. Pass it when the app owns a local direction override. An edge or width change does not require recreating the workspace. The shell has no viewport or folding breakpoint, so it never chooses a device family from a width measurement.

`style.width` replaces the default width utility. Styled defaults use the app's spacing scale via `w-16` and `w-52`, `gap-1` and `gap-2`, and `px-3` and `py-3`. Color and radius come from `surface-raised`, `surface-sunken`, `border`, `primary`, `on-primary`, `text`, `focus`, and `rounded-control`. The forced-colors outline uses the system Highlight color. The only fixed size is the 44-point item hit minimum. Use `unstyled` to supply a separate visual recipe, including width. `ref`, `className`, `style`, and `testID` point to the same enclosing view on each component.

Expanded items expose an icon slot and the destination label. Collapsed items center the authored icon or show the first visible letter of the label. Both glyphs are decorative. Supply a unique, readable `label` even when an icon is present. Initials can repeat and are a fallback for missing icons, not a replacement for a coherent icon set. The component has no loading or error copy because the app owns the destination list and its availability.

## Keyboard and selection

On the web, Tab enters the active enabled tab or the first enabled tab when selection is missing or disabled. Up and Down move focus and wrap past disabled items in either locale. Home and End move to the first or last enabled item. Enter and Space request selection. Focus can move without committing a route change. If the focused tab becomes disabled or is removed, focus moves to the active enabled tab or the first enabled tab. With no enabled tabs the rail releases focus. It does not take focus back from another control. Tab exits the list and the next entry starts at the active tab. [WAI-ARIA Tabs Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)

Use `selectedId` and `onSelectionChange` when a router or workspace store owns the current section. For local tabs, set `defaultSelectedId` and omit `selectedId`. The rail exposes a selected state, a visible focus ring, an enabled pressed/hover recipe, and a disabled state. It adds no transition.

## Verification in this change

The Playwright navigation fixture and existing basic accessibility fixture passed in Chromium with workspace sources. They assert manual activation, skipping disabled destinations, focus repair after disabling or removing a tab, forwarding caller blur events, a visible collapsed fallback, physical edge during direction changes, a preserved draft when moving the edge, caller width precedence, and a selected border under forced colors. The enabled text contrast in the fixture was 5.81:1 selected and 17.79:1 unselected in light mode, and 7.46:1 selected and 13.83:1 unselected in dark mode. Scoped axe checks found no WCAG 2.1 A/AA violations in either fixture theme. These checks and measurements apply to the tested palette and do not replace assistive-technology testing or downstream contrast checks.

The shared renderer keeps the composed rail and pane on React Native views. The pinned Expo UI source has no navigation rail that takes an arbitrary React Native icon slot, and the existing native SwiftUI/Compose rail adapter is a separate option with a glyph-based interface. That adapter was not changed. Native screen-reader speech, physical fold/hinge placement, spatial providers, and installed archive proof for this patch remain unverified.
