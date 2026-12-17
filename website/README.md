# NYC-Tron documentation

[Browse components](https://mikevocalz.github.io/NYC-Tron-UI/components/) ·
[Open Storybook](https://mikevocalz.github.io/NYC-Tron-UI/storybook/) ·
[Run the on-device Button stories](../examples/storybook-native/README.md)

TanStack Start builds a static application shell. Each public component has a
permalink with a Storybook preview, copyable TSX, props, accessibility notes
and platform records. The directory thumbnails come from Chromium renders of
the same Storybook build. Aliases share a preview and retain their own import
and API documentation.

## Build and test

Run these commands from the repository root with Node 24.19 or newer.

```sh
npm --prefix website ci --ignore-scripts
npm --prefix website/start ci --ignore-scripts
npm --prefix website exec -- playwright install chromium
npm --prefix website run verify
npm --prefix website start
```

Open http://127.0.0.1:4173/ or http://127.0.0.1:4173/storybook/.
Set `DOCS_BROWSER_EXECUTABLE` to use an existing Chromium installation.
The shorter `npm --prefix website run build` also requires Chromium to
generate the gallery. Verification additionally checks example types,
navigation, the Storybook manager and accessibility on sampled templates.
Commit the regenerated `docs/library/documentation.json` with source changes.

## Author a preview

1. Add a working example in `src/stories` using an actual component and
   realistic data. Use `Registry.tsx` to select it by package and symbol.
2. Add adjustable inputs in `controls.mjs` and connect them to the example.
   For a hand-authored CSF file, follow `Button.stories.tsx`, register it
   in `.storybook/main.ts` and omit its generated entry in `stories.mjs`.
3. Run `npm --prefix website run storybook` after building the catalog.
   Restart the command after changing the bundled registry or adding a story.
   Check the control in both themes and at a narrow width.
4. Run verification again. Every documentation route needs a corresponding
   Storybook entry and every story must mount in the browser.

React Native Web renders the interactive stories. The docs host maps class
names and theme variables to web styles. Platform-specific web adapters show
their browser behavior. The spatial entry uses its inline fallback.
The 20 Windows and macOS pages use labeled screenshots from
[the native CI run](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/49773570380).
Captions identify the control in context, including three closed anchors.
The on-device sample shares the nine Button stories. Web checks and native
bundle generation do not establish device runtime acceptance.

## GitHub Pages

The public site serves the contents of `website/dist` from the root of the
`gh-pages` branch. Keep `.nojekyll`, the Storybook assets and thumbnails
together with the docs. The deployment job in `library-docs.yml` targets
GitHub Actions publishing when that source is selected for the repository.

To test the project prefix locally, run
`DOCS_PREFIX=/NYC-Tron-UI npm --prefix website start` and visit
http://127.0.0.1:4173/NYC-Tron-UI/components/button/.
