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
bun add "@nyc-tron/core@$(tarball core)" "@nyc-tron/ui@$(tarball ui)" \
  "@nyc-tron/nitro-layouts@$(tarball nitro-layouts)"
bun run typecheck
echo "$app"
