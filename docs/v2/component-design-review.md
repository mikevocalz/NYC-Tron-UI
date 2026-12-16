# Design review of changed controls

The initial family notes used platform guidance when Mobbin searches failed. A later review compared the controls with these shipped screens from Mobbin. The screenshots show visible states and layout. They cannot establish touch target dimensions, focus order, assistive technology behavior or animation timing.

## Dialog and AlertDialog

- [Atoms](https://mobbin.com/screens/8cd2db8e-8735-40ca-82be-828bdea73cf5?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — State what will be lost before offering permanent deletion.
- [Crumbl Cookies](https://mobbin.com/screens/c1ba3137-7a90-41d2-81cd-a05ff6b19593?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Keep a visible close affordance separate from the primary and cancel buttons.
- [Reddit](https://mobbin.com/screens/395a5b99-f969-4f07-ad43-d6c99a5c6c64?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Use an explicit action verb and put the safe choice first when actions share a row.

## Sheet

- [Google Gemini](https://mobbin.com/screens/0da6fef2-36c5-43a0-8bc7-4fa19bf8ce58?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Keep both the focused input and its submit icon above the keyboard.
- [Instagram](https://mobbin.com/screens/e00125b8-de73-4c2e-bf5f-3ed3c642852c?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Give the form room to scroll without losing the primary action.
- [Dott](https://mobbin.com/screens/56d744c3-65a3-4da3-8ae1-fb21f9e3982b?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Let a short acknowledgement use a compact height and leave the prior task visible.

## NavigationRail, NavigationShell, NativeNavigationRail and AppKit Sidebar

- [Dovetail](https://mobbin.com/screens/fac592ad-ef9e-49a9-8a18-7f2c98bee523?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Distinguish the selected destination across its full row when the sidebar floats over content.
- [Superhuman Docs](https://mobbin.com/screens/8ad51837-ff5d-47e6-bd01-e72687a61f81?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Keep the current page identifiable when a child panel opens.
- [Evernote](https://mobbin.com/screens/d52a884e-11f2-4b65-9d9f-62abcd3bfbf5?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Separate primary navigation from the right inspector and preserve the active section.

## Button and TextField

- [Turo](https://mobbin.com/screens/1c6676d0-66b2-4480-a3f4-724e5e3c716a?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Pair the invalid field with an inline error and a disabled submit action.
- [Cal AI](https://mobbin.com/screens/c486705e-4e8b-4ca3-8420-e6cda8d122bf?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Retain the recovery instruction near the field when the main action sits far below it.
- [Neo Financial](https://mobbin.com/screens/69daa743-d69f-4090-9829-7e7280cdf772?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Distinguish the field error from the disabled action with an icon and text.

## Switch

- [Wolt Delivery](https://mobbin.com/screens/069867a2-0812-4315-ab83-d883829ef232?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Separate the short setting name from its explanation.
- [Partiful](https://mobbin.com/screens/dd041961-40ae-4979-82ed-b22525dcc2b4?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Align the switch to the end of the setting row.
- [Cal AI](https://mobbin.com/screens/162b6237-d52c-44aa-bf15-ebb6d7dca4b6?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Keep stacked switch positions consistent when descriptions wrap.

## Radio and Select

- [stoic.](https://mobbin.com/screens/2ee59b3b-ab33-4920-a4d4-3cd63e68c22d?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Keep the mark in the same column for short and long choice names.
- [Aave](https://mobbin.com/screens/85cea99a-343d-4888-91ae-1fb740516011?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Distinguish the leading icon from the selected indicator.
- [Headway](https://mobbin.com/screens/a1122327-7929-46a7-bfbc-d49244c2d334?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Give the group one question and explain that only one answer can be selected.

## Checkbox

- [Instagram](https://mobbin.com/screens/86a678f0-6063-4dd2-bf62-d2336030e4e7?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Keep the checkbox distinct from the group navigation above.
- [Turo](https://mobbin.com/screens/eded250f-1fb1-44d9-bfdb-712115437656?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Expose a visible checkmark next to the selected name and a separate detail affordance.
- [ClassPass](https://mobbin.com/screens/9f3b3daa-94cf-4397-8989-17b698c7852a?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Align marks across groups and keep bulk changes separate from single selections.

## Tooltip and nearby popovers

- [Superhuman Docs](https://mobbin.com/screens/dffc0af3-f810-4f48-82bf-244871d9bf17?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — An editable comment needs a focusable popover. A descriptive tooltip should never own this interaction.
- [Evernote](https://mobbin.com/screens/fc1eec6e-9d6c-4271-9de2-2ada8faded28?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Anchor a contextual panel near the toolbar trigger. Color selection needs an interactive panel.
- [Grammarly](https://mobbin.com/screens/5f5ffa69-f578-4756-bf9b-4d2c818ad823?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Use a menu for selectable commands. Reserve the tooltip for noninteractive help.

## VirtualList

- [Google](https://mobbin.com/screens/4fd15623-12b1-4eb3-ba3d-4a2720e8659f?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Put the result count outside the repeated rows.
- [Copilot](https://mobbin.com/screens/cae80732-b155-48a3-85b9-be4eda2f3ad3?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Account for rows that grow when supporting text wraps.
- [Rakuten](https://mobbin.com/screens/5f25595a-f37a-4bf2-b933-6f1f62ecc064?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) — Preserve room for the keyboard when results include thumbnails.

## What still needs testing

The route-local alert host and the keyboard-aware Sheet address different presentation problems. Check both with the app’s real navigation and keyboard settings. The navigation examples show a selected destination with a visible label. Collapsed navigation still needs a readable fallback where an icon is absent. For custom unstyled buttons, the app must supply focus and disabled cues. Measure them in the actual theme. The [audit](../library/completeness.json) tracks outstanding checks per export.
