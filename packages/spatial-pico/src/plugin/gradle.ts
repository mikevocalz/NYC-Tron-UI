// Gradle text the config plugin writes into a prebuilt Android project. Pure
// strings so node tests can check them without Expo.
//
// Why: com.pico.spatial.ui:platform:6.2.8 (which holds
// SpatialContainerUtils.resizeCurrentWindowContainer) depends on PICO's fork
// of Compose UI and Foundation, com.pico.spatial.ui*:2.1.2. The fork keeps
// the androidx.compose.* package names: PICO ui-android 2.1.2 and AndroidX
// ui-android 1.10.4 share 1,673 class paths. Both cannot ship in one APK.
//
// PICO 2.1.2 forks AndroidX Compose 1.10.4: its POMs depend on
// androidx.compose.runtime:runtime-android, ui-unit-android, ui-util-android,
// ui-geometry-android, animation-android and foundation-layout-android, all at
// 1.10.4. So every project in the build:
// 1. substitutes the forked AndroidX modules with PICO's copies, and
// 2. aligns the Compose modules PICO does not fork to 1.10.4,
// which leaves one Compose graph and one copy of each class.

export const PICO_MAVEN_URL = "https://artifact.bytedance.com/repository/Volcengine/";
export const PICO_PLATFORM_COORDINATE = "com.pico.spatial.ui:platform:6.2.8";
export const PICO_COMPOSE_FORK_VERSION = "2.1.2";
export const ANDROIDX_COMPOSE_BASE_VERSION = "1.10.4";

/** AndroidX module -> PICO fork module. Read from the 2.1.2 POMs on PICO's Maven. */
export const picoComposeForks: Readonly<Record<string, string>> = Object.freeze({
  "androidx.compose.ui:ui": "com.pico.spatial.ui:ui",
  "androidx.compose.ui:ui-android": "com.pico.spatial.ui:ui-android",
  "androidx.compose.ui:ui-graphics": "com.pico.spatial.ui:ui-graphics",
  "androidx.compose.ui:ui-graphics-android": "com.pico.spatial.ui:ui-graphics-android",
  "androidx.compose.ui:ui-text": "com.pico.spatial.ui:ui-text",
  "androidx.compose.ui:ui-text-android": "com.pico.spatial.ui:ui-text-android",
  "androidx.compose.foundation:foundation": "com.pico.spatial.ui.foundation:foundation",
  "androidx.compose.foundation:foundation-android": "com.pico.spatial.ui.foundation:foundation-android",
});

/** Groups whose remaining (unforked) modules are aligned to the 1.10.4 base. */
export const alignedComposeGroups: readonly string[] = Object.freeze([
  "androidx.compose.runtime",
  "androidx.compose.ui",
  "androidx.compose.animation",
  "androidx.compose.foundation",
]);

export const ROOT_MARKER = "// @nyc-tron/spatial-pico: one Compose graph with the PICO fork";
export const APP_MARKER = "// @nyc-tron/spatial-pico: PICO Spatial SDK runtime";

export function picoRootGradleBlock(): string {
  const substitutions = Object.entries(picoComposeForks)
    .map(([from, to]) => `        substitute module('${from}') using module('${to}:${PICO_COMPOSE_FORK_VERSION}') because 'PICO Spatial SDK 6.2.8 ships its own fork of this module'`)
    .join("\n");
  const forked = Object.keys(picoComposeForks).map(m => `'${m}'`).join(", ");
  const groups = alignedComposeGroups.map(g => `'${g}'`).join(", ");
  return `${ROOT_MARKER}
allprojects {
  repositories {
    maven {
      url '${PICO_MAVEN_URL}'
      content { includeGroupByRegex 'com[.]pico[.]spatial([.].*)?' }
    }
  }
  def picoForked = [${forked}] as Set
  def picoAlignedGroups = [${groups}] as Set
  configurations.configureEach {
    resolutionStrategy {
      dependencySubstitution {
${substitutions}
      }
      eachDependency { details ->
        def requested = details.requested
        if (picoAlignedGroups.contains(requested.group) && !picoForked.contains(requested.group + ':' + requested.name)) {
          details.useVersion '${ANDROIDX_COMPOSE_BASE_VERSION}'
          details.because 'PICO Compose ${PICO_COMPOSE_FORK_VERSION} forks AndroidX Compose ${ANDROIDX_COMPOSE_BASE_VERSION}'
        }
      }
    }
  }
}
`;
}

export function picoAppGradleBlock(): string {
  return `${APP_MARKER}
dependencies {
  implementation '${PICO_PLATFORM_COORDINATE}'
}
`;
}

/** Appends `block` once; a second prebuild leaves the file unchanged. */
export function appendOnce(contents: string, block: string, marker: string): string {
  if (contents.includes(marker)) return contents;
  return `${contents.trimEnd()}\n\n${block}`;
}
