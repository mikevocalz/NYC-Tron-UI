# @nyc-tron/openui — integration preview

Use the upstream [OpenUI Lang](https://github.com/thesysdev/openui) engine (1.3.1) with NYC-Tron's own themed React Native components. The host still owns model selection, stream transport, cancellation, state, message persistence and authorization.

This is an opt-in **0.1.0 preview**, outside the fixed NYC-Tron v2 release workspace and its existing archive / owner-approval gates. Do not count this preview as a published v2 archive. An explicit follow-up can promote it into the release inventory after qualification.

## Before you install

This adapter is **not on npm and has no published GitHub Release asset**.
The source lives in [PR #131](https://github.com/mikevocalz/NYC-Tron-UI/pull/131).
It requires `@nyc-tron/ui ^2.0.0`, React 19+ and React Native 0.89+.
Do not pair it with the published v1 rc.3 UI package. Both peer tarballs
must be from a compatible v2 candidate built from the same revision.

The preview depends on `@openuidev/lang-core@1.3.1`,
`@openuidev/react-lang@1.3.1` and `zod@4.6.7`. It does not use
`@openuidev/react-ui`, the stock visual kit, or require an AI provider SDK.
Ordinary Tron apps install none of these OpenUI dependencies.

## Build matching local preview archives

The following is the source-build procedure, not a published-install command.
Check out the PR revision in a clean clone. Run from its repository root
with the documented Node and pnpm toolchain:

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm --filter @nyc-tron/core build
pnpm --filter @nyc-tron/ui build
node tooling/pack-release.mjs .build/openui-preview --packages core,ui
cd integrations/openui
pnpm --ignore-workspace install --frozen-lockfile --ignore-scripts
pnpm --ignore-workspace typecheck
pnpm --ignore-workspace build
pnpm --ignore-workspace test
pnpm --ignore-workspace pack --pack-destination ../../.build/openui-preview
```

Stop if any step fails. Verify the files actually produced in
`.build/openui-preview`. The preview keeps its own `pnpm-lock.yaml`; update it
with `pnpm --ignore-workspace install --lockfile-only` when a dependency
changes. Installing the packed archive into a clean consumer app is still
outstanding. This procedure is not a stable-release or reproducible-build claim.

## Install into a compatible test app

After a successful build, change to the consuming app workspace. Replace
the path below with the absolute archive directory; use the real filenames
emitted by the pack commands:

```sh
TRON_PREVIEW_DIR=/absolute/path/to/NYC-Tron-UI/.build/openui-preview
pnpm add "$TRON_PREVIEW_DIR/nyc-tron-core-2.0.0.tgz" "$TRON_PREVIEW_DIR/nyc-tron-ui-2.0.0.tgz" "$TRON_PREVIEW_DIR/nyc-tron-openui-0.1.0.tgz"
```

The adapter's development link to local UI is not a consumer runtime
dependency. The app supplies React, React Native, and the matching UI package.
Use the consumer's own theme and check peer resolution and native host
compatibility. Do not bypass peer errors.

## Styling

The OpenUI engine provides the language and renderer; Tron supplies the
component implementation. No separate visual theme is added. With Tailwind
v4 and Uniwind, scan the existing UI output and preview output in the host CSS:

```css
@source "../node_modules/@nyc-tron/ui/dist/components";
@source "../node_modules/@nyc-tron/openui/dist";
```

Adjust paths to match the real host and use its own semantic tokens.
Generated content cannot choose arbitrary brand classes. The preview's
renderers use semantic class names today. An app using Unistyles may evaluate
native style props/third-party wrappers for eligible components, but a
class-free OpenUI renderer is not qualified. See the
[styling guide](../../docs/STYLING.md) for the supported choices.

## Server: the component vocabulary

```ts
import { createTronPrompt } from "@nyc-tron/openui/schema";

const instructions = createTronPrompt(["review-practice"]);
// Attach instructions as system context in the existing authorized model route.
// Return raw OpenUI Lang text as deltas using the existing transport.
```

The server entry uses `@openuidev/lang-core` and Zod, not React Native. Model output should be raw OpenUI Lang:

```text
root = Root([heading, summary, next])
heading = Text("Practice summary")
summary = Card("This week", [Metric("Lessons", "7"), Badge("On track", "success")])
next = ActionButton("Review practice", "review-practice")
```

## Client: stream accumulated text

```tsx
import { StreamingResponse } from "@nyc-tron/openui/StreamingResponse";

<StreamingResponse
  response={accumulatedResponse}
  isStreaming={requestInFlight}
  allowedActionIds={["review-practice"]}
  onAction={(id) => {
    if (id === "review-practice") openAuthorizedReview();
  }}
/>
```

Keep a stable mounted message component while appending deltas. Cancel the underlying request on dismissal, and do not promote a partial cancelled response to a completed message. The app persists completed messages and rechecks authorization before performing any real action.

The `library` subpath also exports the module-scoped `tronLibrary` for inspecting the registry or extending it in an independently qualified host. Prefer the guarded StreamingResponse for untrusted model output.

## Component coverage

| Lang component | Real renderer |
| --- | --- |
| Root | React Native View, semantic spacing |
| Text | React Native Text, semantic text token |
| Card | @nyc-tron/ui/components/Card |
| Metric | @nyc-tron/ui/components/data/StatCard |
| Badge | @nyc-tron/ui/components/feedback/Badge |
| ActionButton | @nyc-tron/ui/components/Button |

These are the first six deliberately narrow component contracts. The flat renderer remains limited to these six contracts. The independent [spatial schema and session](../openui-spatial/README.md) and [Viro scene adapter](../openui-viro/README.md) use the same OpenUI Lang engine for spatial panels, images, galleries, models, video, charts, maps, volumes and approved spatial actions. They remain source-only previews.

## Security and runtime boundaries

- No OpenUI cloud, stock UI, model SDK, provider credential or backend tool provider is configured. No built-in action handler is forwarded.
- Action buttons emit only an allowlisted string on a real press, after successful completion; default is disabled. IDs are not links, code, commands, or permission grants.
- Completed programs reject unexpected components, malformed or incomplete output, unresolved references, runtime query/mutation and state declarations. The adapter checks the bounded resolved tree, independent of prompt guidance. The input is capped at 32 Ki UTF-16 code units; leaf text, child counts, and statement counts are bounded.
- The preview turns off Renderer observability publication. The upstream web **development** import can still load DevTools from a CDN. Use synthetic fixtures only until production network behavior and data-handling requirements have been audited.
- The app owns its accessibility policies, safe content region, text scaling, theme, and routing. This does not replace Tron shell, foldable or pane policy.

## Verification

See [DEMO.md](DEMO.md) for a deterministic streaming fixture and manual acceptance matrix. Run `pnpm --ignore-workspace test` to exercise the real upstream parser and prompt/allowlist contract. Source tests do not establish rendered browser/native accessibility or performance.

CI verification: the OpenUI preview lane installs from the preview's lockfile with `--frozen-lockfile`, then runs TypeScript, the build, the six parser/validation/action-policy tests against the upstream 1.3.1 npm packages, and pack. No web, simulator, physical device, native desktop, QNX or XR acceptance claim is made.

Upstream OpenUI is MIT licensed; this adapter imports rather than copies upstream code. The root Tron MIT license applies to the adapter.
