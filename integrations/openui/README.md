# @nyc-tron/openui — integration preview

Use the upstream [OpenUI Lang](https://github.com/thesysdev/openui) engine (1.3.1) with NYC-Tron's own themed React Native components. The host still owns model selection, stream transport, cancellation, state, message persistence and authorization.

This is an opt-in **0.1.0 preview**, outside the fixed NYC-Tron v2 release workspace and its existing archive / owner-approval gates. Do not count this preview as a published v2 archive. An explicit follow-up can promote it into the release inventory after qualification.

## Install and build

From the repository root, on the existing Node/pnpm toolchain:

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm --filter @nyc-tron/core build
pnpm --filter @nyc-tron/ui build
cd integrations/openui
pnpm --ignore-workspace install --no-frozen-lockfile --ignore-scripts
pnpm --ignore-workspace typecheck
pnpm --ignore-workspace build
pnpm --ignore-workspace test
pnpm --ignore-workspace pack
```

Install the resulting preview tarball alongside matching Tron 2.x core/UI tarballs in the consumer. The development dependency on the local Tron UI is just a link for development, not a published runtime dependency. The app supplies React, React Native and its installed Tron UI. The preview has exact direct versions of upstream Lang Core, React Lang and Zod. Until the separate dependency lock is resolved, the preview install is not a frozen reproducible install; do not treat it as a release.

If using Tailwind v4/Uniwind, include the installed preview's `dist` in the existing semantic-token CSS source paths (adjust relative paths to the host). No default OpenUI component package or theme is imported.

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

These are the first six deliberately narrow component contracts. Charts, data tables, inputs, maps, 3D/XR and app-specific components can be added via schema-backed adapters after their platform and action contracts are validated; they are not shipped by this preview.

## Security and runtime boundaries

- No OpenUI cloud, stock UI, model SDK, provider credential or backend tool provider is configured. No built-in action handler is forwarded.
- Action buttons emit only an allowlisted string on a real press, after successful completion; default is disabled. IDs are not links, code, commands, or permission grants.
- Completed programs reject unexpected components, malformed or incomplete output, unresolved references, runtime query/mutation and state declarations. The adapter checks the bounded resolved tree, independent of prompt guidance. The input is capped at 32 Ki UTF-16 code units; leaf text, child counts, and statement counts are bounded.
- The preview turns off Renderer observability publication. The upstream web **development** import can still load DevTools from a CDN. Use synthetic fixtures only until production network behavior and data-handling requirements have been audited.
- The app owns its accessibility policies, safe content region, text scaling, theme, and routing. This does not replace Tron shell, foldable or pane policy.

## Verification

See [DEMO.md](DEMO.md) for a deterministic streaming fixture and manual acceptance matrix. Run `pnpm --ignore-workspace test` to exercise the real upstream parser and prompt/allowlist contract. Source tests do not establish rendered browser/native accessibility or performance.

Local verification: six parser/validation/action-policy tests passed against extracted upstream 1.3.1 npm packages. Full installation and TypeScript build attempts were terminated by the task environment; the separate CI lane is intended to surface dependency/build issues. No web, simulator, physical device, native desktop, QNX or XR acceptance claim is made.

Upstream OpenUI is MIT licensed; this adapter imports rather than copies upstream code. The root Tron MIT license applies to the adapter.
