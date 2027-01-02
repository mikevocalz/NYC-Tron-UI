# Distribution proposal

Install published archives from GitHub Releases while the owner considers npm separately.

## Recommendation

Keep GitHub Release tarballs for 2.0.0. The release requires 21 archives, including five spatial packages; the [release archive inventory](v2/release-archives.md) lists them. Every package stays private on npm, and the release gates enforce that contract. npm distribution is an owner decision; this proposal publishes nothing.

## What npm would require

Confirm scope/package availability and publishing access; complete licensing and source-availability review; settle peer-range policy and supported runtime claims.

Coordinate private flags, package versions, dist-tags, provenance, release automation and rollback across the release packages. Preserve the exact independently tested desktop archives. Add clean npm consumers for each supported lane before claiming the path works.

Only the owner’s exact version/checksum GitHub comment satisfies stable distribution approval. These docs do not alter that record.
