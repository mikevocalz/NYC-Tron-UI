# Internal build-process records

Historical records of how NYC-Tron UI was built: phase reports and proofs
(`completion/`), dated Qt runs (`qt/`), library run receipts (`library-evidence/`),
the Forge import lookup (`forge-imports/`), Forge-era notes (`docs/`) and old agent
profiles and device flows (`agents/`). They are not product docs and are not
shipped: no npm package, release archive, llms file or docs site includes them,
and `.gitattributes` marks the folder `export-ignore`. Some repository tests and
`tooling/release-readiness.mjs` still read files here. Records keep the paths they
were written with (`docs/completion/...` is now `internal/completion/...`). The frozen
`completion/reports/2026-11-22-forge-program/tooling/tests/` copy is not run.
