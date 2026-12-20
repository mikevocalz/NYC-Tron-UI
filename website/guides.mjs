export const publishedVersion='1.0.0-rc.3';
const install=`npm install --allow-remote=all \\\n  https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v${publishedVersion}/nyc-tron-core-${publishedVersion}.tgz \\\n  https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v${publishedVersion}/nyc-tron-ui-${publishedVersion}.tgz`;
export const documentedExample=`import { Button } from "@nyc-tron/ui/components/Button";\n\nexport default function App() {\n  return <Button title="Hello" onPress={() => {}} />;\n}\n`;
export const guides=[
{
  slug:'getting-started',
  title:'Getting started',
  description:'Choose a release, install only the packages your app needs and use individual component imports.',
  sections:[
    {
      title:'Start with your app',
      paragraphs:[
        'NYC-Tron is an independent UI library for React Native and Expo. It ships general app components. Your app owns its theme, navigation, state and layout. Install the packages you need, then import each component from its own documented subpath.',
        'The installation guide uses the published v'+publishedVersion+' GitHub Release archives. The v2.0.0 source candidate is not a stable release. The new stable/preview list is a proposal awaiting owner confirmation.',
        'Editor controls such as faders, timelines and color pickers live in Nitro Forge’s @nitro-forge/editor-controls, which builds on Tron. They are not required for ordinary apps.',
        'Generative streaming UI is optional: @nyc-tron/openui is a separate v0.1.0 integration preview in PR #131. It is not part of the published release, the fixed v2 archive inventory or the default UI dependency graph.'
      ],
      links:[
        {label:'Installation',href:'/guides/installation/'},
        {label:'Browse components',href:'/components/'},
        {label:'OpenUI integration preview',href:'/guides/openui/'}
      ]
    },
    {
      title:'Choose a contract',
      paragraphs:[
        'Each component page names the public import, generated props, example, accessibility notes, proposed stability and measured platforms. Aliases remain visible. Native-only controls retain their host requirements.'
      ]
    }
  ]
},
{
  slug:'installation',
  title:'Installation',
  description:'Install a matching core and UI pair, then add only the packages and peers required by your features.',
  sections:[
    {
      title:'Choose a version',
      paragraphs:[
        'Published: v'+publishedVersion+' is the last documented v1 release tag. Packages are GitHub Release tarballs, not npm registry packages.',
        'Candidate: v2.0.0 source is under verification and owner distribution review. Do not invent a v2 download URL or call the source candidate a stable release. The OpenUI v0.1.0 integration requires Tron UI 2.x and is not a published tarball.',
        'Start with the same release version for all selected Tron packages. Keep exact tarball URLs or verified local archive paths in package.json and commit your package-manager lockfile.'
      ],
      links:[
        {label:'Published releases and checksum assets',href:'https://github.com/mikevocalz/NYC-Tron-UI/releases'},
        {label:'Read distribution requirements',href:'/guides/distribution/'},
        {label:'Complete installation reference',href:'https://github.com/mikevocalz/NYC-Tron-UI/blob/feat/openui-generative-streaming-preview/docs/INSTALLATION.md'}
      ]
    },
    {
      id:'create-app', title:'Create an app (optional)',
      paragraphs:[
        'Already have an Expo app? Skip this step and run the install command from the app/workspace that consumes Tron. Keep its existing package manager, runtime, navigation and window contract.'
      ],
      code:'npx create-expo-app@5.0.0 my-app --template blank-typescript@59.0.5\ncd my-app'
    },
    {
      id:'release-install', title:'Install the published core and UI',
      code:install,
      paragraphs:[
        'This is the standard themed-app baseline. Core provides theme and pure layout policies; UI provides general components. It does not install all of Tron’s optional packages. npm 12 requires --allow-remote=all for remote tarballs; npm 11 ignores the flag. Use npm for these URLs rather than expo install: the tested Expo CLI path rejects remote URLs.',
        'The equivalent pnpm add or bun add takes those same two exact archive URLs. Use the package manager already selected by your app; do not create competing lockfiles.',
        'For candidate testing, build the reviewed v2 source with pnpm install --frozen-lockfile and pnpm pack:release, then install the matching local archives from release-packs. Verify the version, native host lane, peers and SHA256SUMS first. This does not qualify or publish v2.'
      ]
    },
    {
      title:'Add packages by feature',
      paragraphs:[
        'Buttons, cards, fields, data tables, menus and other general controls: @nyc-tron/ui, plus core for the standard theme/layout setup. Unrelated native or rendering engines are not required just to import Button.',
        'Master/Detail/Inspector and adaptive window panes: add @nyc-tron/panes and its core, React Native and Zustand peers. Corner-cut path and overlay placement math: @nyc-tron/geometry. Icons: @nyc-tron/icons, including its documented React Native SVG peer.',
        'Native Expo controls and navigation: choose @nyc-tron/expo-controls, @nyc-tron/native-controls or @nyc-tron/native-navigation only when needed. Native charts: @nyc-tron/native-charts. Review each required Expo, React Native, platform and peer range.',
        'Hardware shortcuts, system media services and hinge geometry: choose @nyc-tron/hardware-keys, @nyc-tron/platform-services or @nyc-tron/reserved-regions respectively.',
        'Spatial and isolated desktop adapters require their own documented hosts and evidence. Do not mix the React Native 0.85 Windows lane into a React Native 0.89 mobile app. Spatial packages in the v2 candidate are not published v1 packages.',
        'Generative UI in chat: only opt in to @nyc-tron/openui when prototyping against a qualified local Tron 2.x candidate, not for ordinary screens. See the separate OpenUI guide for the source build steps.'
      ],
      links:[
        {label:'Public component and import catalog',href:'/components/'},
        {label:'Package and peer inventory',href:'https://github.com/mikevocalz/NYC-Tron-UI#packages'},
        {label:'UI subpaths and optional peers',href:'https://github.com/mikevocalz/NYC-Tron-UI/blob/main/packages/ui/README.md'},
        {label:'OpenUI preview',href:'/guides/openui/'}
      ]
    },
    {
      title:'Import by component',
      code:documentedExample,
      paragraphs:[
        'Import independent public component subpaths rather than a barrel that loads unrelated modules. Additional component imports within a package do not require separate tarballs. Native adapters and some optional peers have their own install/build requirements.',
        'Copy this example to App.tsx. Your app still owns the font, color, radius and density. Connect the optional default Tron theme or your own semantic tokens before using the example in production.'
      ]
    },
    {
      title:'Alternative: copy specific source components',
      code:'npx shadcn@4.23.0 add @nyc-tron/Button @nyc-tron/layout/Divider',
      paragraphs:[
        'Use source-copy installation only when you want to own and maintain a component implementation rather than receive package upgrades. First merge the registry entry from the repository’s components.json into your app’s existing shadcn configuration, retaining your aliases. The registry URL follows main by default; pin a specific commit for reproducibility.',
        'Enable TypeScript, Uniwind and the semantic tokens, add the copied directory to Tailwind’s source paths, and preserve license notices. The registry excludes native and runtime-dependent components that must instead be installed as packages. This is not an OpenUI installation path.'
      ],
      links:[
        {label:'Source registry setup',href:'https://github.com/mikevocalz/NYC-Tron-UI#copy-components-with-shadcn'},
        {label:'Source-copy exclusions',href:'https://github.com/mikevocalz/NYC-Tron-UI/blob/main/registry-excluded.json'}
      ]
    },
    {
      title:'Run your target',
      code:'npx expo start\n# For web, add the Expo-compatible web peers first:\nnpx expo install react-native-web react-dom\nnpx expo start --web',
      paragraphs:[
        'A development build is required for native modules that Expo Go does not include. Core UI components do not by themselves prove a native adapter is installed or measured.',
        'If npm reports ERESOLVE, compare the app runtime and optional peer ranges with the support guide. Do not use --legacy-peer-deps to hide a mismatch. A working source import is also not platform acceptance evidence.'
      ],
      links:[
        {label:'Theming',href:'/guides/theming/'},
        {label:'Platform support',href:'/guides/platform-support/'}
      ]
    }
  ]
},
{
  slug:'openui',
  title:'OpenUI integration (preview)',
  description:'Use OpenUI Lang to stream generated interfaces with NYC-Tron components in a chat. The app owns its backend, theme, state and authorized actions.',
  sections:[
    {
      title:'Status and when to use it',
      paragraphs:[
        'PR #131 introduces @nyc-tron/openui v0.1.0, an optional integration preview separate from the standard release workspace. It depends on Tron UI 2.x and the upstream OpenUI Lang 1.3.1 packages. It is not published and is not counted among the 21 v2 release candidate archives.',
        'Use the standard core/UI packages for ordinary authored screens. Opt into OpenUI only for generated chat responses. The adapter renders actual Tron components and inherits your app’s tokens. It does not import the OpenUI stock component package or replace your AI SDK, model provider, state store or application shell.',
        'Source and parser validation is not a native or browser rendering result. In the initial preview six parser and action-policy tests passed; installation, build/typecheck, frozen preview lockfile and rendered platform acceptance were not established in the task environment. Consult PR evidence for subsequent results.'
      ],
      links:[
        {label:'Draft integration PR #131',href:'https://github.com/mikevocalz/NYC-Tron-UI/pull/131'},
        {label:'Upstream OpenUI source',href:'https://github.com/thesysdev/openui'}
      ]
    },
    {
      title:'Build locally for evaluation',
      code:'corepack enable\npnpm install --frozen-lockfile\npnpm --filter @nyc-tron/core build\npnpm --filter @nyc-tron/ui build\ncd integrations/openui\npnpm --ignore-workspace install --no-frozen-lockfile --ignore-scripts\npnpm --ignore-workspace typecheck\npnpm --ignore-workspace build\npnpm --ignore-workspace test\npnpm --ignore-workspace pack',
      paragraphs:[
        'In a source checkout containing the reviewed OpenUI preview, run this from the repository root. Use the resulting local preview tarball only after the commands succeed. Install it into your consumer alongside matching Tron 2.x core and UI candidate tarballs. The consumer also supplies React and React Native at the adapter’s documented peer versions.',
        'There is no npm registry or release URL for the preview today. Do not run npm install @nyc-tron/openui or mix it with the published v1 archives. The standalone preview dependency lock is not frozen; a successful pack is not stable-release or device approval.',
        'Include the installed preview’s dist directory in the consumer Tailwind/Uniwind source paths alongside the existing Tron UI sources. Keep your existing tokens.'
      ],
      links:[
        {label:'Source build instructions and limits',href:'https://github.com/mikevocalz/NYC-Tron-UI/tree/feat/openui-generative-streaming-preview/integrations/openui'}
      ]
    },
    {
      title:'Server: prompt from the shared vocabulary',
      code:'import { createTronPrompt } from "@nyc-tron/openui/schema";\n\nconst instructions = createTronPrompt(["review-practice"]);\n// Attach instructions to the authorized model request.\n// Stream raw OpenUI Lang text to the client.',
      paragraphs:[
        'The server schema entry uses upstream Lang Core and Zod without React Native. Your authorized model route still owns model selection, system context, stream transport, cancellation and persistence.'
      ]
    },
    {
      title:'Client: accumulate and render deltas',
      code:'import { StreamingResponse } from "@nyc-tron/openui/StreamingResponse";\n\n<StreamingResponse\n  response={accumulatedResponse}\n  isStreaming={requestInFlight}\n  allowedActionIds={["review-practice"]}\n  onAction={(id) => {\n    if (id === "review-practice") openAuthorizedReview();\n  }}\n/>',
      paragraphs:[
        'Append deltas to host-owned state and render the same mounted message throughout the request. Cancel the underlying request on dismissal. Do not mark partial cancelled output as a completed message.',
        'StreamingResponse is the guarded client entry for untrusted model output. Its initial vocabulary comprises Root and Text (React Native primitives), Card, Metric (StatCard), Badge and ActionButton (Tron Button). Charts, data tables, inputs, maps, 3D and XR are not supported by this initial integration.',
        'Inspect the module-scoped tronLibrary through @nyc-tron/openui/library for development and independently qualified extensions. Do not bypass the guarded renderer for untrusted responses.'
      ],
      links:[
        {label:'Deterministic preview and manual acceptance plan',href:'https://github.com/mikevocalz/NYC-Tron-UI/blob/feat/openui-generative-streaming-preview/integrations/openui/DEMO.md'}
      ]
    },
    {
      title:'Security and platform boundaries',
      paragraphs:[
        'The renderer does not wire a backend tool provider, execute model-generated commands or forward built-in actions. Action buttons emit only a host-allowlisted string on a real press after a valid completed stream; the default is disabled. Re-check user/session authorization in the host before executing any action.',
        'The adapter rejects malformed or unresolved completed programs, unsupported components, query/mutation and state declarations and over-limit input. Renderer observability publication is disabled; upstream web development can still load its DevTools from a CDN. Use synthetic data pending network and data-handling review.',
        'Do not treat this guide, source tests or upstream capabilities as proof of browser, iOS, Android, native desktop, QNX or XR support. Qualify the installed preview on each intended platform before release.'
      ]
    }
  ]
},
{slug:'theming',title:'Theming',description:'Use the optional default theme and provider, override its tokens, or keep your app’s own tokens in charge.',sections:[{title:'Choose the styling path',paragraphs:['Tailwind v4 + Uniwind is the documented default and powers Tron’s semantic-token recipes. The default neutral theme is optional, not your app’s required design. Your app may override the named tokens and control density, typography and radii.','Use React Native style props and unstyled only where the component actually exposes them; check its public props. Not every component exposes a complete styling bypass. Native SwiftUI, Compose, AppKit and WinUI controls may retain OS-specific appearances and support different customization; test their documented host adapters.','React Native Unistyles is optional to a consumer and is not a Tron dependency or an interchangeable replacement for Uniwind. A withUnistyles wrapper for components with supported style/unstyled props is a candidate integration that the consuming app must implement and qualify. Tron’s className recipes still need Uniwind unless an implementation explicitly replaces or bypasses them.','The optional OpenUI preview renders Tron controls and semantic classNames, so it uses the host’s existing Tailwind/Uniwind configuration. It does not introduce a theme or Unistyles runtime of its own.'],links:[{label:'Detailed styling guide',href:'https://github.com/mikevocalz/NYC-Tron-UI/blob/feat/openui-generative-streaming-preview/docs/STYLING.md'},{label:'OpenUI styling and integration',href:'/guides/openui/'}]},{title:'How components get their colors',paragraphs:['Components never hardcode colors. Every recipe reads semantic tokens such as --color-primary and --color-surface-raised. NYC-Tron ships an optional neutral light and dark default theme and a TronThemeProvider; your app can use them, override any token, or replace them with its own. There is no NYC-MON palette in the library.']},{title:'Use the default theme',code:'@import "tailwindcss";\n@import "uniwind";\n@import "@nyc-tron/core/theme.css";\n@source "../node_modules/@nyc-tron/ui/dist/components";',paragraphs:['Resolve @source from the location of your own stylesheet. theme.css declares every token for Uniwind’s light and dark variants, so Tailwind generates the utilities the components use. Redefine a token after the import to change it. Import the file from CSS; a JavaScript import resolves to the presets module.']},{title:'Wrap the app in TronThemeProvider',code:'import { createTronTheme } from "@nyc-tron/core/theme";\nimport { tronLightTheme } from "@nyc-tron/core/presets/tron";\nimport { TronThemeProvider } from "@nyc-tron/ui/components/theme/TronThemeProvider";\n\nconst brand = createTronTheme(tronLightTheme, { colors: { primary: "#6d28d9" } });\n\nexport function Root({ children }) {\n  return <TronThemeProvider theme={brand}>{children}</TronThemeProvider>;\n}',paragraphs:['Without a theme prop the provider uses tronLightTheme or tronDarkTheme; colorScheme is "system" by default and also takes "light" or "dark". createTronTheme deep-merges your overrides into a base theme and validates the result. useTronTheme() returns the nearest provider’s theme, resolved scheme and variables, or null without a provider.','The provider passes the theme to Uniwind’s ScopedVariables (an optional peer). On web it sets the tokens and the @expo/ui web variables on a wrapper element. On iOS and Android Uniwind resolves className utilities below it against the theme; native @expo/ui controls keep platform colors. It has been checked with unit and source tests, not on a device or simulator.']},{title:'Or define the tokens yourself',code:'@theme {\n  --color-primary: #1f5fd1;\n  --color-on-primary: #ffffff;\n  --color-surface-raised: #ffffff;\n  --color-surface-sunken: #f1f3f6;\n  --color-border: #7a8799;\n  --color-text: #15181d;\n  --color-text-muted: #5a626e;\n  --color-danger: #b42318;\n  --color-on-danger: #ffffff;\n  --color-accent: #1f7a6d;\n  --color-info: #1d5fa8;\n  --color-success: #1e7a3c;\n  --color-focus: #1f5fd1;\n  --radius-control: 8px;\n  --radius-card: 12px;\n}',paragraphs:['This path needs no provider and no import from the presets. These are the default light values; define light and dark values through your Tailwind/Uniwind runtime, and test every text, focus and control-boundary pair in your own palette. Missing optional tokens can leave a recipe uncolored without a build error.','The default palette passes WCAG 2.1 AA: text pairs at least 4.5:1, border and focus at least 3:1 against both surfaces. The reference border in the older part of the token guide is 1.58:1 and is unsuitable when it is the only visible input boundary.'],links:[{label:'Full token contract, default values and deprecated aliases',href:'https://github.com/mikevocalz/NYC-Tron-UI/blob/main/docs/THEME_TOKENS.md'}]}]},
{slug:'platform-support',title:'Platform support',description:'Separate component stability from evidence for a runtime, platform and interaction.',sections:[{title:'Proposed library tiers',paragraphs:['Tier 1: iOS simulator, Android emulator and web. Every confirmed stable component must pass its individual library evidence packet before stable publication.','Tier 2: publish the measured component lists for Spark macOS and React Native Windows. Their host versions remain isolated and below UI’s React Native peer floor. Use the documented scoped override and only the lane’s support list.','Tier 3: visionOS, Quest, PICO and physical-hardware scenarios are not verified for 1.0.0. This includes pen/palm, fold postures, screen-reader speech and multi-display.']},{title:'Read a platform badge',paragraphs:['Supported means a recorded measurement exists for that named import in the cited lane. Struck means the lane measurement failed it. Not verified means there is insufficient evidence. None of these badges approves a stability proposal.','Historical D5 measurements retain their rc.1 archive, date and graph. They are not fresh rc.3 evidence. Native compilation, source tests, web rendering and screen-reader speech are separate claims.'],links:[{label:'Exact runtime lanes and desktop support lists',href:'https://github.com/mikevocalz/NYC-Tron-UI/blob/main/docs/SUPPORT.md'}]}]},
{slug:'migration',title:'Migration',description:'Move between candidates: the editor-control import change, app state and platform contracts.',sections:[{title:'From rc.2 to the standalone library candidate',paragraphs:['Breaking: the owner moved the editor controls to Nitro Forge (decision D10, 2026-11-28). Replace each @nyc-tron/ui/components/forge/<path> import with @nitro-forge/editor-controls/<path>. The three precision helpers stayed in Tron: components/forge/inputs/precision, precision-scrubber-model and PrecisionScrubber are now components/shell/precision, precision-scrubber-model and PrecisionScrubber. docs/library/editor-controls-migration.json lists every removed subpath with its replacement. Every other public import path is unchanged.','Compare generated API snapshots, manifests and release checksum files before upgrading. Install the exact candidate’s core and UI archives together. Keep desktop adapter archives from their independently tested lanes.','Your app’s Zustand stores, imperative refs, authored navigation shell, window dimensions and XR scene geometry remain yours. An upgrade is not permission to change them.']},{title:'Deprecations',paragraphs:['Existing theme aliases remain accepted. A deprecation must name its replacement and migration path before removal. Stable API removal or type changes require a major release and an owner decision. Preview changes must be labelled in release notes.']}]},
{slug:'changelog',title:'Changelog',description:'Changes by release and migration notes.',sections:[{title:'Separate OpenUI preview',paragraphs:['PR #131 introduces the optional @nyc-tron/openui v0.1.0 adapter. This is a draft source integration, not a published v2 archive or a changed owner-approval record.'],links:[{label:'OpenUI integration status and usage',href:'/guides/openui/'}]},{title:'v2 release candidate',paragraphs:['The candidate adds five spatial packages and adaptive layouts. Navigation preserves composed text input. Dialogs and popovers skip unavailable controls and return focus to the trigger when closed. Expo 59 runs in a separate test app.']},{title:'v'+publishedVersion,paragraphs:['Editor controls moved to @nitro-forge/editor-controls. The precision helpers moved to components/shell. See the migration guide for import changes.'],links:[{label:'Release archives',href:'https://github.com/mikevocalz/NYC-Tron-UI/releases/tag/v'+publishedVersion}]},
{title:'v1.0.0-rc.2',paragraphs:['Published as sixteen GitHub Release tarballs with SHA256SUMS. The install path and candidate-specific evidence are recorded in the release and support documents.'],links:[{label:'Exact rc.2 release',href:'https://github.com/mikevocalz/NYC-Tron-UI/releases/tag/v1.0.0-rc.2'}]}]},
{slug:'versioning',title:'Versioning policy',description:'Define the public contract before making a stability promise.',sections:[{title:'Stable components',paragraphs:['A confirmed stable API is covered by Semantic Versioning: compatible fixes are patches; compatible additions are minors; removals, renames, incompatible types or behavior require a major. Broader support claims require their own evidence.','Stable labels are not yet confirmed in the current proposed manifest. A label alone cannot satisfy release evidence.']},{title:'Preview components',paragraphs:['Preview is an explicitly experimental API outside the stable component promise. It may change in a minor only when clearly labelled preview in the manifest, docs and changelog. Announce the old and new contract with a migration example.','Preview does not mean inaccessible, undocumented or safe to claim on unmeasured platforms. Preserve compatibility where practical and document all changes.']},{title:'Deprecation and distribution',paragraphs:['Announce deprecation before removal, retain the old import where compatible and explain migration. Package versions remain synchronized across release archives. The owner approves any public export removal, rename or type change.'],links:[{label:'Semantic Versioning 2.0.0',href:'https://semver.org/'}]}]},
{slug:'contributing',title:'Contributing',description:'Add a component, its documentation and evidence in one reviewable change.',sections:[{title:'Extend the existing owner',paragraphs:['Read AGENTS.md, the public API snapshots and existing component before adding another abstraction. Reusable UI belongs in NYC-Tron; document engines remain in their owning applications. Never import @nitro-forge into Tron.','Use Zustand for component/app state and refs for resources. Keep app-owned semantic tokens and existing platform/window contracts.']},{title:'Update the inventory and docs',code:'pnpm build\nnode tooling/api-surface.mjs\nnode tooling/api-signatures.mjs\nnode tooling/library-components.mjs --write\nnpm --prefix website ci\nnpm --prefix website run build\nnpm --prefix website test',paragraphs:['Add or update the independent package subpath, declarations, meaningful tests, component example and accessibility notes. Regenerate snapshots only while reviewing the API diff. Every public symbol must be classified; a new component must enter the manifest and docs.','Propose a stability label with a reason; the owner confirms it. A stable target needs unit/model, rendered web, installed-tarball iOS/Android, static accessibility and documentation evidence. Do not mark an unrun check passed.']},{title:'Review',paragraphs:['Open a draft PR with skill outputs, actual command/CI evidence and independent reviewer findings. Preserve licenses and dated proof. Do not merge or mark ready on the owner’s behalf.']}]},
{slug:'distribution',title:'Distribution proposal',description:'Install published archives from GitHub Releases.',sections:[{title:'Recommendation',paragraphs:['The v2 release requires 21 archives, including five spatial packages. All packages remain private on npm. The separate @nyc-tron/openui v0.1.0 source preview is not one of the 21 archives; it requires independent qualification and an explicit distribution decision before publication.']},{title:'What npm would require',paragraphs:['Confirm scope/package availability and publishing access; complete licensing and source-availability review; settle peer-range policy and supported runtime claims.','Coordinate private flags, package versions, dist-tags, provenance, release automation and rollback across the release packages. Preserve the exact independently tested desktop archives. Add clean npm consumers for each supported lane before claiming the path works.','Only the owner’s exact version/checksum GitHub comment satisfies stable distribution approval. These docs do not alter that record.']}]}
];

export function resolveGuides(ownerConfirmation){
 if(ownerConfirmation==='pending')return guides;
 return guides.map(g=>({...g,sections:g.sections.map(section=>({...section,paragraphs:section.paragraphs?.map(p=>p.replace('The new stable/preview list is a proposal awaiting owner confirmation.','The stable/preview list follows the confirmed manifest.').replace('Stable labels are not yet confirmed in the current proposed manifest.','Stable labels follow the owner-confirmed manifest.'))}))}));
}
