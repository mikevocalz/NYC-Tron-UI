#!/usr/bin/env bash
# A plugin portal outage during settings evaluation can stop the build
# before any Android task starts. Retry that resolution failure once.
set -euo pipefail
log=$(mktemp)
trap 'rm -f "$log"' EXIT
if ./gradlew "$@" 2>&1 | tee "$log"; then
  exit 0
else
  status=$?
fi
if ! grep -Fq "could not resolve plugin artifact 'org.gradle.toolchains.foojay-resolver-convention:" "$log"; then
  exit "$status"
fi
echo 'Retrying Gradle after Foojay plugin resolution failed.' >&2
sleep 15
./gradlew "$@" --refresh-dependencies
