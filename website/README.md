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

## Edit a guide

The nine guides are Markdown files. [guides.mjs](guides.mjs) lists them in
site order and turns each one into the page data at build time; the same
objects produce `llms/guides.txt` and the guides in `llms-full.txt`. Edit the
Markdown, then regenerate and check:

```sh
node tooling/llms.mjs --write
node --test tooling/tests/guides.test.mjs
npm --prefix website run verify
```

| Guide | Source |
| --- | --- |
| Getting started, Installation, Theming, Platform support | [docs/guides/](../docs/guides/) |
| Migration | [docs/MIGRATION.md](../docs/MIGRATION.md) |
| Changelog | [CHANGELOG.md](../CHANGELOG.md) |
| Versioning policy | [docs/VERSIONING.md](../docs/VERSIONING.md) |
| Contributing | [CONTRIBUTING.md](../CONTRIBUTING.md) |
| Distribution proposal | [docs/DISTRIBUTION_PROPOSAL.md](../docs/DISTRIBUTION_PROPOSAL.md) |

Each file starts with a `# Title` and a one-paragraph description. Use `##`
sections, paragraphs, `-` lists and at most one fenced code block per section;
put the code block last in its section, because the page shows it after the
text. A link to another guide's Markdown file becomes a site link. Tables are
rejected. Release download URLs must use the version in
`packages/ui/package.json`; the build fails otherwise.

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

The public site serves the contents of `website/dist` from the site root:
`components/`, `guides/`, `storybook/`, `previews/` and `.nojekyll`. Keep the
Storybook assets and thumbnails together with the docs.

[library-docs.yml](../.github/workflows/library-docs.yml) builds and verifies
the site, then its `deploy` job publishes `website/dist` with
`actions/deploy-pages` on every push to `main` and on a manual run from `main`
(Actions > Library documentation > Run workflow). The job publishes only when
the repository's Pages source is **GitHub Actions** (Settings > Pages > Build
and deployment > Source). The current site was published by hand to the
`gh-pages` branch with the same layout, so switching the source keeps every
URL.

To publish by hand instead, build the site and push the contents of
`website/dist` to the root of `gh-pages`:

```sh
npm --prefix website run verify
git worktree add /tmp/gh-pages gh-pages
rsync -a --delete --exclude .git website/dist/ /tmp/gh-pages/
git -C /tmp/gh-pages add -A
git -C /tmp/gh-pages commit -m "Publish documentation from $(git rev-parse --short HEAD)"
git -C /tmp/gh-pages push origin gh-pages
```

To test the project prefix locally, run
`DOCS_PREFIX=/NYC-Tron-UI npm --prefix website start` and visit
http://127.0.0.1:4173/NYC-Tron-UI/components/button/.
