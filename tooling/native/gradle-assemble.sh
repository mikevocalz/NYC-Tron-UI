#!/usr/bin/env bash
# Foojay only provisions JVM toolchains. Both Android workflows already install
# the JDK 17 requested by React Native's included Gradle build.
set -euo pipefail
tmp=$(mktemp -d)
restore=false
cleanup() {
  if "$restore"; then cp "$tmp/settings" "$settings"; fi
  rm -rf "$tmp"
}
trap cleanup EXIT
# Maven Central can temporarily fail to serve the Kotlin plugin marker.
# Retry only that resolution error, preserving the pinned version, repositories
# and command arguments. A compiler or task failure must return immediately.
assemble() {
  local delay status
  for delay in 0 20 60; do
    if (( delay )); then
      echo "Kotlin plugin resolution failed. Retrying in ${delay}s." >&2
      sleep "$delay"
    fi
    if ./gradlew "$@" 2>&1 | tee "$tmp/log"; then
      return 0
    else
      status=$?
    fi
    grep -Fq -e "could not resolve plugin artifact 'org.jetbrains.kotlin.jvm:org.jetbrains.kotlin.jvm.gradle.plugin:2.3.21'" \
      -e "could not resolve plugin artifact 'org.jetbrains.kotlin.jvm:org.jetbrains.kotlin.jvm.gradle.plugin:2.2.0'" "$tmp/log" || return "$status"
  done
  return "$status"
}
if assemble "$@"; then
  exit 0
else
  status=$?
fi
plugin=org.gradle.toolchains.foojay-resolver-convention
if ! grep -Fq "could not resolve plugin artifact '$plugin:$plugin.gradle.plugin:1.0.0'" "$tmp/log"; then
  exit "$status"
fi

# Limit the fallback to the exact RN 0.88.1 / 0.89.0 settings in disposable
# consumers. Keep the tested archives, repositories and toolchain checks intact.
settings="$(cd .. && pwd -P)/node_modules/@react-native/gradle-plugin/settings.gradle.kts"
if [[ -n "${RUNNER_TEMP:-}" && "$settings" == "$RUNNER_TEMP/"* &&
      -f "$settings" && -n "${JAVA_HOME:-}" ]] &&
   [[ "$(realpath "$settings")" == "$settings" ]] &&
   grep -Fq "Settings file '$settings' line: 16" "$tmp/log" &&
   [[ "$(sha256sum "$settings" | cut -d' ' -f1)" == 819ba27b5bc1d5db25b8fcb44f0b5361a8946fbba601cd9ca3a8026723719c1e ]] &&
   "$JAVA_HOME/bin/javac" -version 2>&1 | grep -Eq '^javac 17([.]|$)'; then
  echo 'Foojay unavailable. Retrying with the installed JDK 17 and no toolchain downloads.' >&2
  cp "$settings" "$tmp/settings"
  restore=true
  sed '/^plugins { id("org\.gradle\.toolchains\.foojay-resolver-convention")/d' "$tmp/settings" > "$settings"
  assemble "$@" -Porg.gradle.java.installations.auto-download=false
else
  echo 'Retrying Gradle after Foojay plugin resolution failed.' >&2
  sleep 15
  assemble "$@" --refresh-dependencies
fi
