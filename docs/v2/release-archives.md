# v2 release archive inventory

Both `2.0.0` and its prereleases use 21 release archives. It keeps the 16 v1 identities and adds the five top-level spatial packages.

- `@nyc-tron/spatial`
- `@nyc-tron/spatial-android-xr`
- `@nyc-tron/spatial-pico`
- `@nyc-tron/spatial-quest`
- `@nyc-tron/spatial-visionos`

The release packer selects the exact workspace names for the version. It freshly packs 12 workspace archives for v1 or 17 for v2. The kitchen-sink job supplies the exact installed core and UI archives. The Windows and AppKit jobs supply their isolated, accepted desktop archives. Existing merge checks still bind those four archives to the tested version and commit. The two desktop merges also bind the shared dependency bytes from native acceptance.

Before retaining the candidate, the workflow verifies all 19 assembled workspace archives against the manifest hash supplied by the native build job. It retains that manifest and the original workspace checksums alongside the combined 21-archive `SHA256SUMS`. The run summary prints the SHA-256 of the combined file for owner review. A checksum for rc.1 cannot authorize 2.0.0.

The v2 readiness check requires exactly that archive set, verifies each SHA-256, and checks each archive's package name, version and private flag against its checkout manifest. An additional archive, a missing provider, or a provider with a changed version blocks the candidate. The existing library evidence gate still runs for prereleases, and stable distribution approval remains bound to the existing checksum and owner review checks.

NitroUI stays a separate host per [the v2 foundation](nitro-foundation.md). The nested `packages/nitro-ui/layouts` package is outside this release archive inventory. Including it would require an explicit packaging and verification change for the separate host.

Listing a package in the v2 archive set does not establish acceptance. The release workflow still needs its installed consumer and platform evidence from the candidate commit. The archive inventory gate is not an Expo 59 qualification, device test or authorization to publish.

## Verify a candidate without publishing

Push the proposed commit to the dedicated `v2/verify-candidate` branch. The release workflow reads the UI package version, runs the release checks including spatial Chromium, and retains the assembled archives before readiness review. A branch push skips tag creation and publication. Inspect the candidate and readiness artifacts from the same run. Dispatching the release workflow manually still requests publication.

The fresh consumer resolves installed spatial exports under default, browser, React Native and TypeScript conditions. It checks target paths and file presence. Runtime coverage comes from the separate platform tests.

A newer candidate push supersedes an older verification run. Tagged releases and manual publication runs use a separate concurrency group. If the only remaining check is owner approval, the verification summary includes the exact comment for the reviewed bytes. The owner posts it on the candidate pull request after reviewing the retained archives and notices. The workflow never posts an approval. Record the comment URL, version and manifest hash in the distribution review record and run verification again. Any change to the archive checksums requires a new review.
