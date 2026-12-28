# NYC-Tron documentation

This private documentation application builds one permalink for each public
component in `docs/library/components.json`, plus nine guides. The site uses
Tron's existing semantic web primitives and real React Native Web controls.
Its Tailwind theme belongs only to this app. The private host uses Tailwind’s
documented important import flag so utility recipes take precedence over React
Native Web’s unlayered reset; its className bridge preserves real RNW controls,
events and refs. This is not a change to the library styling contract. It does not alter a consuming
app's tokens, native window dimensions or orientation.

```sh
npm --prefix website ci --ignore-scripts
npm --prefix website run build
npm --prefix website test
npm --prefix website start
```

Open `http://127.0.0.1:4173`. Routes are static entry documents with lazy-loaded
per-component data, so the initial app does not download every props table.
The current bundle is built from the workspace's real component sources.
Native-only component examples name their required host; the docs do not
mount Windows or AppKit native controls in a web fallback.

```sh
node tooling/library-docs.mjs --check-examples
npm --prefix website exec playwright install chromium
npm --prefix website run test:browser
```

The compiler reads reviewed public declaration graphs and matching-version
React Native declarations to generate props tables and check all examples.
It is not a native build or runtime acceptance receipt. External native
contracts that cannot be flattened remain visible by exact declaration type.
Generated files are build outputs; `docs/library/documentation.json` is the
checked-in manifest-to-documentation map used by release tooling.

Stability labels remain proposals until owner confirmation. No documentation
build, automated accessibility result or example typecheck approves distribution.

## Test coverage

Open `/testing/` in the built site. Search by symbol or import path. Each
component page lists current checks, device details, links to runs and the
categories still open in the baseline audit. An empty build shows unverified
imports. The earlier desktop measurements and simulator, emulator and browser
runs stay separate. A mounted docs page proves only the page rendered.

The **Test coverage site** workflow collects same-repository main runs for the
exact commit and uploads `tested-documentation`. Serve that artifact to show
the results. Building without the result files will show empty current counts.
The workflow does not change a deployment or the release gate.

- **Installed browser matrix** checks 13 imports in Chromium, WebKit and Firefox
  on relevant PRs and main pushes. It includes root and direct paths for five
  controls, plus direct Sheet, Dialog and AlertDialog imports.
- [Tron physical device checks](../tooling/device-cloud/README.md) runs ten
  imports on one selected mobile target. Each run uses paid device minutes.
- **Tron hardware lab** requires an administrator-provisioned, isolated runner
  labeled `tron-<target>`, Bash, Node 24, Git and a host-specific
  `tron-device-test` executable. Restrict the runner group to this workflow
  on main and protect the hardware-lab environment. No hardware drivers ship
  with the dashboard. The script receives the target, Git SHA and destination
  JSON path. It must build that checkout, execute the device checks, write
  observed results and fail on transport or setup errors.

A failed workflow is linked at target level. The collector discards older
passes for that target. A failed assertion in a completed report marks the
affected import as a regression. Missing checks stay open. The conservative
full badge requires all seven checks across all 16 tracked targets plus a
closed baseline audit. Platform-specific controls will remain partial until
a reviewed applicability policy exists. TV and wearables are outside the
current support inventory.

### Device report contract

For local review set `TRON_RESULTS` to a directory of `<target>.json` files
and run `npm --prefix website run build`. Each file contains `revision`
(the full Git SHA) and a nonempty `results` array. Each result has the exact
manifest `id`, `target`, `device` with OS version, `check`, `runUrl` for
the producing Actions run, and optional `status` (passed or failed).
See [coverage.mjs](coverage.mjs) for accepted keys. Duplicate observations
for the same import, target and check fail the build. A local report is for
preview only. The collector validates workflow identity and run links.

Before expanding coverage, capture the following evidence on the actual host.

| Check | Evidence |
| --- | --- |
| render | Mount the installed import and assert the expected visible controls. |
| interaction | Verify callback counts, disabled states, focus, editing and cancellation. |
| visual | Compare approved light and dark images across themes, sizes and states. |
| accessibility | Check spoken names, values, order, focus return, text scaling and reduced motion with the platform reader. |
| adaptive | Preserve selection and draft text through rotation, split windows, fold postures and display changes. |
| input | Exercise keyboard, pointer and supported stylus, wheel, gaze or controller input. |
| performance | Record frame times and memory under repeated use against the host's reviewed budget. |

On R1 and QNX, check that a wheel detent moves only the focused list. Repeat
inside a modal, at each edge and after dismissal. Verify scrolling in both
directions with ScrollView and LegendList and confirm no duplicate events.
For pens check palm rejection and cancellation. For headsets verify focus,
activation and dismissal on the headset. Keep session recordings and logs
with the run. These are outstanding hardware checks.
