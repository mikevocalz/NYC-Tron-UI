#!/bin/sh
# Builds the NitroUI layouts consumer from packed release tarballs.
#
#   tooling/v2/layouts-consumer/create.sh <packs-dir> <destination-parent>
#
# <packs-dir> holds the tarballs from `node tooling/pack-release.mjs`. The
# script scaffolds a NitroUI 0.3.0 app with create-nitro-ui, replaces its
# source with this directory's src/, and installs @nyc-tron/core,
# @nyc-tron/ui and @nyc-tron/nitro-layouts from the tarballs. Run the app
# with `bun run ios` / `bun run android` from the printed directory.
set -eu
packs=$(cd "$1" && pwd)
parent=$(cd "$2" && pwd)
here=$(cd "$(dirname "$0")" && pwd)
app="$parent/TronLayoutsConsumer"
[ ! -e "$app" ] || { echo "$app exists; remove it first" >&2; exit 1; }
cd "$parent"
bunx create-nitro-ui@0.3.0 TronLayoutsConsumer
cd "$app"
rm -rf src
cp -R "$here/src" src
tarball() { ls "$packs"/nyc-tron-$1-*.tgz | head -n 1; }
# @nyc-tron/ui declares react-native as a peer for its React Native
# components. This app imports only its keyboard-map subpath, which has no
# React Native import, so peers are not auto-installed here.
printf '[install]\npeer = false\n' > bunfig.toml
# Tarballs go in as file: dependencies. @nyc-tron/ui and the layouts package
# declare @nyc-tron/core as a peer, which is not on npm, so overrides point
# every request for it at the same tarball. The v2 contract (#98) pins one
# Nitro runtime, nitro-core 1.0.0-alpha.nightly.138; NitroUI 0.3.0 publishes
# exact .137 dependencies, so nitro-core and nitrogen are overridden too.
node -e '
const fs = require("fs"), [core, ui, layouts] = process.argv.slice(1);
const p = JSON.parse(fs.readFileSync("package.json", "utf8"));
Object.assign(p.dependencies, { "@nyc-tron/core": "file:" + core, "@nyc-tron/ui": "file:" + ui, "@nyc-tron/nitro-layouts": "file:" + layouts });
const nitro = "1.0.0-alpha.nightly.138.g43e09c161101";
p.overrides = { "@nyc-tron/core": "file:" + core, "@nyc-tron/ui": "file:" + ui, "nitro-core": nitro, nitrogen: nitro };
fs.writeFileSync("package.json", JSON.stringify(p, null, 2) + "\n");
' "$(tarball core)" "$(tarball ui)" "$(tarball nitro-layouts)"
bun install
bun run typecheck
echo "$app"
