# NYC-Tron UI — product and contribution rules

First read the source layout skill from NYC-MON:
`mikevocalz/nyc-mon/skills/mikevocalz-foldable-layouts/SKILL.md`, 2026-10-15
revision, Git blob `d60f539b263863027ec7593ffaea38304ad1e5d8`.
Read official Expo skills and relevant native platform API docs before making
native changes. Preserve the existing Moyo and NYC-MON product contracts.

1. **One UI owner:** general app components live under
   `packages/ui/src/components/` and expose per-component package subpaths.
   Editor controls (canvas, layers, timeline, audio, spreadsheet, office and
   similar) belong to `@nitro-forge/editor-controls` in Nitro Forge
   ([D10](docs/V1_DECISIONS.md#d10-editor-controls-move-to-nitro-forge)); do
   not add them or a `components/forge/` tree here. Engine operations are never
   defined or copied here. No import from or dependency on `@nitro-forge/*` in
   this repository; `tooling/verify-packages.mjs` enforces both.
2. **Components never hardcode colors.** Every recipe reads the semantic
   tokens (docs/THEME_TOKENS.md) through Tailwind v4 + Uniwind CSS. Tron ships
   an optional neutral default light/dark theme (`@nyc-tron/core/presets/tron`,
   `@nyc-tron/core/theme.css`) and `TronThemeProvider`; the consuming app can
   override any token or replace the theme entirely, and fonts, radius,
   density and motion stay app-overridable. No NYC-MON palette, duplicate
   styling stack, or raw HTML UI.
3. **Platform implementations must be real.** Windows native Fluent
   NavigationView, macOS AppKit controls, iOS SwiftUI and Android Compose are
   separate adapter workstreams. Do not claim them implemented by RN Views.
   Expo Modules v2 only on compatible Expo 58 hosts, Nitro v1 only where ABI
   verified; Spark SDK 55 desktop must remain isolated.
4. **Navigation shell policy, NOT width-only device guesses:**
   ordinary native phone -> bottom tabs; verified foldable/dual-screen/tablet/
   headset -> physical RIGHT rail even in RTL; Windows desktop -> LEFT
   collapsible drawer; macOS desktop -> native sidebar; web -> header and
   phone-width tabs. Preserve the app-authored router's selection.
5. **Adaptive geometry:** multiple hinges, offset panes, zero-width separating
   folds, nonoccluding creases, book/tabletop modes; no controls overlapping
   hinges. Product state and media/call/XR session live above layout wrappers.
6. **Dependency isolation:** no monolithic barrel importing specialized
   instruments, no whole Forge dependency for an audio scrubber, no engine
   dependency from UI. Per-component subpath imports must resolve independently.
7. **State/motion:** existing Zustand/refs and authored motion adapters;
   avoid useState for new app state. No duplicate pane/Inspector implementations.
8. **Accessibility:** keyboard, VoiceOver/TalkBack/Narrator, pointer, text
   scaling, high contrast, RTL, reduced motion and drag cancellation are gates.
9. **Provenance:** preserve original source and third-party licenses. The
   repository is public. Packages ship only as GitHub Release tarballs (see
   README); don't publish to npm until licensing, native support and consumer
   acceptance are documented.
10. **Honesty:** report unit/source checks separately from actual simulator,
    Surface Duo, headset, Windows or macOS native validation.

## Writing and native skills

User requirement (2026-11-06): apply `nyc-mon/skills/no-ai-slop/SKILL.md` to
user-facing updates and documentation. Use the relevant React Native, Nitro v1,
Swift/Kotlin/C++ and native testing skills before implementation or debugging.
Keep each skill's platform/version guidance aligned with this repository's
pinned runtime and preserve its state, window and ownership contracts.

User requirement (2026-11-07): use subagents for scoped implementation and independent review. Apply relevant native, domain and project skills, and the no-ai-slop skill, to implementation and reports.

## Native feel and adaptive content

User direction (2026-11-09): learn from Expo Exact and its Softwear preview.
Read [Native feel and adaptive content](docs/EXACT_NATIVE_FEEL.md) before changing
shared control presentation or responsive composition. Explicit supported app
styling wins; unspecified presentation uses native platform defaults, followed
by documented shared fallbacks. Keep appearance choices consistent between app
surfaces and native hosts. Constrain reading/form widths, arrange related content
within the current safe container, and preserve mounted children and product
state while resizing. Continue using the navigation and pane owners above.
Record browser and native evidence separately; upstream speed claims are not
NYC-Tron measurements.

## Approved v1 completion checkpoint

User direction (2026-11-22): NYC-Tron UI is an independent UI library.
Nitro Forge consumes Tron; Tron never imports, waits on, or is gated by Forge.
Forge owns its component acceptance program. Tron's v1 scope comes from its
public exports and its own library evidence, documentation and distribution
review, as recorded in [D9](docs/V1_DECISIONS.md#d9-standalone-ui-library-v1).

User direction (2026-11-27 and 2026-11-28,
[D10](docs/V1_DECISIONS.md#d10-editor-controls-move-to-nitro-forge)): Tron
ships general app components only. The editor controls moved to
`@nitro-forge/editor-controls`, which removed the 453 `./components/forge/*`
subpaths and added 20 general subpaths. That removal is the one exception to
D9's rule that no public import path is removed.

Preserve all other public APIs and dated evidence. The manifest, program handoff and
stable-gate migration land separately; this decision does not change validators
or acceptance statuses. Stable publication still requires the owner's own
comment approving the exact version and sixteen-archive checksum binding.

## Program handoff transition

The former program ledger URL is now a pinned pointer to Forge. Original
records, validator and regression tests remain under the dated completion
report archive. The standalone release gate reads `docs/library/components.json` and exact
candidate evidence. The read-only historical reader lives inside the dated
archive; Qt correspondence and archived program rows cannot block Tron release.
Qt correspondence is a dated downstream case study, and the Forge import map
is a lookup only; since D10 it reads moved rows from
`docs/library/editor-controls-migration.json`. Do not change acceptance or owner-approval records to make
this intermediate transition pass.

## For AI agents

Agents that use the library in an app start at [llms.txt](llms.txt) and
[SKILL.md](SKILL.md) (the Agent-native section below). For an export-level
lookup, read [llms/index.txt](llms/index.txt), one group file under `llms/`,
and [registry/components.json](registry/components.json) (schema in
`registry/schema.json`). Follow [skills/nyc-tron-ui/SKILL.md](skills/nyc-tron-ui/SKILL.md):
per-component subpath imports, the app's semantic tokens, Zustand state and
the accessibility notes on each component. `llms/` and `registry/` are
generated by `node tooling/llms.mjs --write` from
`docs/library/components.json` and the docs catalog; never edit them by hand.
Regenerate them in the same change as an inventory update; CI checks them with
`node tooling/llms.mjs --check`. The root `llms.txt` and `llms-full.txt` come
from `tooling/docs/build-llms.mjs`. The rules above still apply.

## Agent-native

User direction (2026-11-19): make the library usable by agents and by people who never open this repo. Nothing in this section replaces a rule above. It adds the files an agent reads first and the commands that keep them honest.

Read order for an agent that consumes the library: [`SKILL.md`](SKILL.md) (also at `skills/nyc-tron-ui/SKILL.md` for skill installers), then [`llms.txt`](llms.txt), then one page at `docs/components/<id>.md`. `llms-full.txt` holds every page and is about 500k tokens; do not read it whole.

- **Pages.** `docs/components/` has one page per registry item (147: 141 `@nyc-tron/ui` subpaths and 6 `@nyc-tron/core` support modules). Format and CI checks: [`docs/agent-native/doc-template.md`](docs/agent-native/doc-template.md). Tier 1 pages (64) are hand-reviewed and say `docs: "handwritten"`. Tier 2 pages say `docs: "generated"` and keep every section between `generated:begin` and `generated:end` markers.
- **Regenerate, do not hand-edit.** After a change to a component's props, imports, tokens or comments, run `node tooling/docs/build-docs.mjs`, then `node tooling/docs/build-llms.mjs` and `node tooling/docs/build-site.mjs`. Commit the result. `.github/workflows/docs.yml` regenerates all three and fails on any diff. To write a generated page by hand, set its front matter to `docs: "handwritten"` and delete the markers; the generator then leaves it alone.
- **Check.** `node tooling/docs/check-docs.mjs` runs the 12 template checks plus registry, link, token and import-form checks (both install labels present, every example specifier resolves to a registry `files[].target`). It exits non-zero on a failure. Pass `--tsc <tsc.js> --node-modules <dir>` to type-check the examples with both forms mapped to the source; `node tooling/docs/check-docs-control.mjs` proves the checks fail on planted bad pages.
- **Registry files are generated.** `registry.json`, `r/*.json` and `registry-excluded.json` come from `tooling/registry/build-registry.mjs`. Do not edit them. The registry namespace entry lives in `components.json`.
- **Tokens, not literals.** A new colour, spacing, radius, font size or opacity in `packages/*/src` is a token, never a literal. Colours are the 13 theme variables. Spacing keys are unit multiples (`space[2]` is 8px; write half steps as `space[1.5]`, and note `border[1]` is 1px, each table has its own keys). The gate `tooling/codemod/check-no-hardcoded.mjs` covers padding, margin, gap, radius, borderWidth, fontSize, lineHeight, opacity, 44pt min sizes and colour literals. It does not check offsets (`top`, `left`, `right`, `bottom`), width, height, flex, zIndex, shadowRadius, elevation or native code. `docs/agent-native/tokens.json` is the inventory and `docs/agent-native/audit-literals.mjs` counts what is left. A page's front-matter `tokens` list comes from the source scan, so a new literal shows up in a docs diff.
- **Claims stay narrow.** `a11yStatus` is `reviewed-pass`, `reviewed-fail` or `unverified` for tier 1, from reading source (rule 10 applies). `verified` needs a rendered check and an `Evidence:` path. Every `Install` section gives a "Registry install" block (the command and the `@/components/nyc-tron/ui/...` import) and a "Tarball install" block (the `@nyc-tron/ui/...` import), and every `Example` uses the registry import. The registry install stays unverified until a clean app installs from the live `r/` URL. The URL ref is `ref` in `tooling/registry/config.json` (`main` until a release tag exists); `node tooling/registry/set-ref.mjs <ref>` changes it. Native-only packages are listed in `registry-excluded.json` and install from the release tarball.
- **Writing.** Pages, `llms.txt`, `SKILL.md` and this section follow the no-ai-slop rule above: lead with the point, name the prop or file, no marketing words.
