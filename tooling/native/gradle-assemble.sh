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

# Several Gradle tasks can report the same failed download. Require every
# failure block to end in the same redirected GET and TLS disconnect.
only_react_aar_disconnect() {
  awk '
    BEGIN {
      file = "react-android-0.89.0-release.aar"
      artifact = file " (com.facebook.react:react-android:0.89.0)"
      path = "/maven2/com/facebook/react/react-android/0.89.0/" file
    }
    /^FAILURE:/ {
      if (expected) exit 1
      if ($0 == "FAILURE: Build failed with an exception.") expected = 1
      else if (/^FAILURE: Build completed with [1-9][0-9]* failures\.$/ && $5 > 1) expected = $5
      else exit 1
      next
    }
    /^[0-9]+: Task failed with an exception\.$/ {
      if (step || numbered >= expected || numbered != complete || expected <= 1 || $1 != (complete + 1) ":") exit 1
      numbered++
      next
    }
    /^\* What went wrong:$/ {
      if (step || complete >= expected || (expected > 1 && numbered != complete + 1)) exit 1
      step = 1
      next
    }
    /^BUILD / {
      if (finished || !expected || step || complete != expected || !/^BUILD FAILED in ([0-9]+[hm] )*[0-9]+(ms|s)$/) exit 1
      finished = 1
      next
    }
    step && NF {
      sub(/^ +/, "")
      if (step == 1 && /^Execution failed for task /) step++
      else if (step == 2 && /^> Error while evaluating property /) next
      else if (step == 2 && /^> Could not resolve all files for configuration .*:releaseCompileClasspath\047\.$/) step++
      else if (step == 3 && index($0, "> Failed to transform " artifact " to match attributes ") == 1) step++
      else if (step == 4 && $0 == "> Could not download " artifact) step++
      else if (step == 5 && $0 == "> Could not get resource \047https://repo.maven.apache.org" path "\047.") step++
      else if (step == 6 && $0 == "> Could not GET \047https://repo.reactnative.dev" path "\047.") step++
      else if (step == 7 && $0 == "> Remote host terminated the handshake") step++
      else if (step == 8 && $0 == "* Try:") { step = 0; complete++ }
      else exit 1
    }
    END { if (!finished) exit 1 }
  ' "$tmp/log"
}

gradle_attempt() {
  local status
  if ./gradlew "$@" 2>&1 | tee "$tmp/log"; then
    return 0
  else
    status=$?
  fi
  if [[ "$status" == 1 && "$1" == assembleRelease ]] && only_react_aar_disconnect; then
    echo 'React Native release AAR download disconnected. Retrying the same Gradle build once in 20s.' >&2
    sleep 20
    # Keep any active mirror and toolchain settings. Reject further recovery.
    ./gradlew "$@"
    exit $?
  fi
  return "$status"
}

# A resolved Kotlin plugin can still fail on a transitive dependency. Preserve
# the original Gradle arguments and any active recovery script on this retry.
run_gradle() {
  local status
  if [[ -f "$tmp/central.gradle" ]]; then
    gradle_attempt "$@" --init-script "$tmp/central.gradle"
    return $?
  fi
  if gradle_attempt "$@"; then
    return 0
  else
    status=$?
  fi
  if grep -Eq "Could not (GET|HEAD) 'https://repo[.]maven[.]apache[.]org/maven2/[^']+'[.] Received status code 429 from server:" "$tmp/log"; then
    echo "Maven Central throttled the build. Retrying via Google's Central mirror." >&2
  elif grep -Fq "Build file '$(cd .. && pwd -P)/node_modules/@react-native/gradle-plugin/build.gradle.kts'" "$tmp/log" &&
       grep -Fq "could not resolve plugin artifact 'com.ncorti.ktfmt.gradle:com.ncorti.ktfmt.gradle.gradle.plugin:0.22.0'" "$tmp/log"; then
    echo "Retrying React Native's ktfmt 0.22.0 marker on the Gradle Plugin Portal." >&2
  else
    return "$status"
  fi
  cat > "$tmp/central.gradle" <<'EOF'
// Change only the endpoint of an existing Central repository. Its filters,
// metadata rules, dependency verification and all other repositories stay put.
def mirrorCentral = { repositories ->
  repositories.withType(org.gradle.api.artifacts.repositories.MavenArtifactRepository).configureEach { repo ->
    // Reading a custom URL can prematurely realize a credentials provider.
    // Only inspect Gradle's default mavenCentral() repositories.
    if (repo.name ==~ /MavenRepo[0-9]*/ &&
        repo.url?.toString() in ['https://repo.maven.apache.org/maven2/', 'https://repo.maven.apache.org/maven2']) {
      repo.url = 'https://maven-central.storage-download.googleapis.com/maven2/'
    }
  }
}
gradle.beforeSettings { settings ->
  // Expo ships this included build without settings. Its implicit Plugin
  // Portal redirects the Kotlin plugin and its transitive BOM to Central.
  if (settings.settingsDir.toPath().endsWith('node_modules/expo-modules-core/expo-module-gradle-plugin') &&
      settings.pluginManagement.repositories.isEmpty() &&
      !new File(settings.settingsDir, 'settings.gradle').exists() &&
      !new File(settings.settingsDir, 'settings.gradle.kts').exists()) {
    settings.pluginManagement.repositories.maven { repo ->
      repo.url = 'https://maven-central.storage-download.googleapis.com/maven2/'
      repo.content { filter ->
        ['2.2.21', '2.3.21'].each { version ->
          filter.includeVersion('org.jetbrains.kotlin.jvm', 'org.jetbrains.kotlin.jvm.gradle.plugin', version)
          filter.includeVersionByRegex('org[.]jetbrains[.]kotlin', '.+', java.util.regex.Pattern.quote(version))
        }
        filter.includeVersion('org.jetbrains.kotlinx', 'kotlinx-coroutines-core-jvm', '1.8.0')
        filter.includeVersion('org.jetbrains.kotlinx', 'kotlinx-coroutines-bom', '1.8.0')
        filter.includeVersion('com.google.code.gson', 'gson', '2.11.0')
        filter.includeVersion('com.google.code.gson', 'gson-parent', '2.11.0')
        filter.includeVersion('com.google.errorprone', 'error_prone_annotations', '2.27.0')
        filter.includeVersion('com.google.errorprone', 'error_prone_parent', '2.27.0')
      }
    }
    settings.pluginManagement.repositories.gradlePluginPortal()
  }
  // Expo's generated Android settings use the implicit Plugin Portal, which
  // redirects settings-plugin dependencies (including parent POMs) to Central.
  // beforeSettings runs before custom repository declarations are evaluated.
  def appSettings = new File(settings.settingsDir, 'settings.gradle')
  if (settings.gradle.parent == null && settings.settingsDir.name == 'android' &&
      settings.pluginManagement.repositories.isEmpty() && appSettings.isFile()) {
    def source = appSettings.getText('UTF-8')
    if (source.contains('includeBuild(reactNativeGradlePlugin)') &&
        source.contains('includeBuild(expoPluginsPath)') &&
        source.contains('id("com.facebook.react.settings")') &&
        source.contains('id("expo-autolinking-settings")') &&
        !(source =~ /\brepositories\s*\{/)) {
      settings.pluginManagement.repositories.maven { repo ->
        repo.url = 'https://maven-central.storage-download.googleapis.com/maven2/'
        repo.content { filter ->
          // Source allowlist for the SDK 58/59 settings classpaths. Gradle
          // still selects versions from the original dependency declarations.
          filter.includeVersion('org.jetbrains.kotlin', 'kotlin-stdlib', '2.2.0')
          filter.includeVersion('org.jetbrains.kotlin', 'kotlin-stdlib', '2.2.21')
          filter.includeVersion('org.jetbrains.kotlin', 'kotlin-stdlib', '2.3.21')
          filter.includeVersion('org.jetbrains.kotlin', 'kotlin-stdlib-common', '2.2.21')
          filter.includeVersion('org.jetbrains.kotlin', 'kotlin-stdlib-common', '2.3.21')
          filter.includeVersion('org.jetbrains', 'annotations', '13.0')
          filter.includeVersion('org.jetbrains.kotlinx', 'kotlinx-serialization-json', '1.6.3')
          filter.includeVersion('org.jetbrains.kotlinx', 'kotlinx-serialization-json-jvm', '1.6.3')
          filter.includeVersion('org.jetbrains.kotlinx', 'kotlinx-serialization-core', '1.6.3')
          filter.includeVersion('org.jetbrains.kotlinx', 'kotlinx-serialization-core-jvm', '1.6.3')
          filter.includeVersion('org.jetbrains.kotlinx', 'kotlinx-serialization-bom', '1.6.3')
          filter.includeVersion('com.google.code.gson', 'gson', '2.8.9')
          filter.includeVersion('com.google.code.gson', 'gson-parent', '2.8.9')
          filter.includeVersion('com.google.guava', 'guava', '31.0.1-jre')
          filter.includeVersion('com.google.guava', 'guava-parent', '31.0.1-jre')
          filter.includeVersion('com.google.guava', 'guava-parent', '26.0-android')
          filter.includeVersion('com.google.guava', 'failureaccess', '1.0.1')
          filter.includeVersion('com.google.guava', 'listenablefuture', '9999.0-empty-to-avoid-conflict-with-guava')
          filter.includeVersion('com.google.code.findbugs', 'jsr305', '3.0.2')
          filter.includeVersion('org.checkerframework', 'checker-qual', '3.12.0')
          filter.includeVersion('com.google.errorprone', 'error_prone_annotations', '2.7.1')
          filter.includeVersion('com.google.errorprone', 'error_prone_parent', '2.7.1')
          filter.includeVersion('com.google.j2objc', 'j2objc-annotations', '1.3')
          filter.includeVersion('com.squareup', 'javapoet', '1.13.0')
          filter.includeVersion('org.sonatype.oss', 'oss-parent', '7')
          filter.includeVersion('org.sonatype.oss', 'oss-parent', '9')
          // The Worklets buildscript inherits this plugin repository list.
          // Keep the Spotless marker on the Portal. Its dependencies redirect
          // to Central, including JGit and Commons parent POMs.
          def worklets = new File(settings.settingsDir.parentFile, 'node_modules/react-native-worklets/android/build.gradle.kts')
          if (worklets.isFile() && worklets.getText('UTF-8').contains('id("com.diffplug.spotless") version "8.1.0"')) {
            filter.includeVersion('com.diffplug.durian', 'durian-collect', '1.2.0')
            filter.includeVersion('com.diffplug.durian', 'durian-core', '1.2.0')
            filter.includeVersion('com.diffplug.durian', 'durian-io', '1.2.0')
            filter.includeVersion('com.diffplug.durian', 'durian-swt.os', '4.3.0')
            filter.includeVersion('com.diffplug.spotless', 'spotless-lib', '4.1.0')
            filter.includeVersion('com.diffplug.spotless', 'spotless-lib-extra', '4.1.0')
            filter.includeVersion('com.diffplug.spotless', 'spotless-plugin-gradle', '8.1.0')
            filter.includeVersion('com.googlecode.concurrent-trees', 'concurrent-trees', '2.6.1')
            filter.includeVersion('com.googlecode.javaewah', 'JavaEWAH', '1.2.3')
            filter.includeVersion('com.squareup.okhttp3', 'okhttp', '4.12.0')
            filter.includeVersion('com.squareup.okio', 'okio', '3.6.0')
            filter.includeVersion('com.squareup.okio', 'okio-jvm', '3.6.0')
            filter.includeVersion('commons-codec', 'commons-codec', '1.19.0')
            filter.includeVersion('dev.equo.ide', 'solstice', '1.8.1')
            filter.includeVersion('org.apache', 'apache', '35')
            filter.includeVersion('org.apache.commons', 'commons-parent', '85')
            filter.includeVersion('org.eclipse.jgit', 'org.eclipse.jgit', '7.4.0.202509020913-r')
            filter.includeVersion('org.eclipse.jgit', 'org.eclipse.jgit-parent', '7.4.0.202509020913-r')
            filter.includeVersion('org.eclipse.platform', 'org.eclipse.osgi', '3.23.200')
            filter.includeVersion('org.jetbrains.kotlin', 'kotlin-stdlib', '1.8.21')
            filter.includeVersion('org.jetbrains.kotlin', 'kotlin-stdlib', '1.9.10')
            filter.includeVersion('org.jetbrains.kotlin', 'kotlin-stdlib', '2.3.0')
            filter.includeVersion('org.jetbrains.kotlin', 'kotlin-stdlib-common', '1.9.10')
            filter.includeVersion('org.jetbrains.kotlin', 'kotlin-stdlib-jdk7', '1.8.21')
            filter.includeVersion('org.jetbrains.kotlin', 'kotlin-stdlib-jdk7', '1.9.10')
            filter.includeVersion('org.jetbrains.kotlin', 'kotlin-stdlib-jdk8', '1.8.21')
            filter.includeVersion('org.jetbrains.kotlin', 'kotlin-stdlib-jdk8', '1.9.10')
            filter.includeVersion('org.junit', 'junit-bom', '5.13.1')
            filter.includeVersion('org.slf4j', 'slf4j-api', '1.7.36')
            filter.includeVersion('org.slf4j', 'slf4j-parent', '1.7.36')
            filter.includeVersion('org.sonatype.oss', 'oss-parent', '5')
            filter.includeVersion('org.tukaani', 'xz', '1.9')
          }
        }
      }
      settings.pluginManagement.repositories.gradlePluginPortal()
    }
  }
  // The marker and implementation are published on the Plugin Portal.
  // Ask that repository first for these two modules and no other requests.
  if (settings.settingsDir.toPath().endsWith('node_modules/@react-native/gradle-plugin')) {
    settings.pluginManagement.repositories.maven { repo ->
      repo.url = 'https://plugins.gradle.org/m2/'
      repo.content { filter ->
        filter.includeVersion('com.ncorti.ktfmt.gradle', 'com.ncorti.ktfmt.gradle.gradle.plugin', '0.22.0')
        filter.includeVersion('com.ncorti.ktfmt.gradle', 'plugin', '0.22.0')
      }
    }
  }
  mirrorCentral(settings.pluginManagement.repositories)
  mirrorCentral(settings.dependencyResolutionManagement.repositories)
}
gradle.beforeProject { project ->
  mirrorCentral(project.buildscript.repositories)
  mirrorCentral(project.repositories)
}
EOF
  gradle_attempt "$@" --init-script "$tmp/central.gradle"
}

# Maven Central can temporarily fail to serve the Kotlin plugin marker.
# Retry only the pinned plugin resolution errors. A compiler or task failure
# must return immediately.
assemble() {
  local delay status version
  local marker=org.jetbrains.kotlin.jvm:org.jetbrains.kotlin.jvm.gradle.plugin
  for delay in 0 20 60; do
    if (( delay )); then
      echo "Kotlin plugin resolution failed. Retrying in ${delay}s." >&2
      sleep "$delay"
    fi
    if (( delay == 60 )); then
      # Each pinned JVM marker POM depends only on this exact Kotlin plugin.
      # Resolve that module directly through Gradle's
      # existing plugin repositories. Leave all other requests untouched.
      echo "Resolving kotlin-gradle-plugin $version directly." >&2
      cat > "$tmp/kotlin.gradle" <<EOF
gradle.beforeSettings { settings ->
  settings.pluginManagement.resolutionStrategy.eachPlugin { details ->
    if (details.requested.id.id == 'org.jetbrains.kotlin.jvm' && details.requested.version == '$version') {
      details.useModule('org.jetbrains.kotlin:kotlin-gradle-plugin:$version')
    }
  }
}
EOF
      set -- "$@" --refresh-dependencies --init-script "$tmp/kotlin.gradle"
    fi
    if run_gradle "$@"; then
      return 0
    else
      status=$?
    fi
    # The marker may resolve while its buildscript classpath is unavailable.
    # Bound this retry to the included RN plugin and the exact missing versions.
    if grep -Fq "Error resolving plugin [id: 'com.facebook.react.settings']" "$tmp/log" &&
       grep -Fq "configuring project ':gradle-plugin'" "$tmp/log" &&
       grep -Fq "Could not resolve all artifacts for configuration 'classpath'" "$tmp/log" &&
       grep -Fq -e 'Could not find org.jetbrains.kotlin:kotlin-stdlib:2.3.0.' \
         -e 'Could not find org.jetbrains.kotlin:kotlin-gradle-plugins-bom:2.2.0.' \
         -e 'Could not find io.github.java-diff-utils:java-diff-utils:4.15.' "$tmp/log"; then
      echo "Retrying the React Native plugin classpath with Google's Maven Central mirror." >&2
      cat > "$tmp/classpath.gradle" <<'EOF'
gradle.beforeSettings { settings ->
  if (settings.settingsDir.toPath().endsWith('node_modules/@react-native/gradle-plugin')) {
    settings.pluginManagement.repositories.maven { repo ->
      repo.url = 'https://maven-central.storage-download.googleapis.com/maven2/'
      repo.content { filter ->
        filter.includeVersion('org.jetbrains.kotlin', 'kotlin-stdlib', '2.3.0')
        filter.includeVersion('org.jetbrains.kotlin', 'kotlin-gradle-plugins-bom', '2.2.0')
        filter.includeVersion('io.github.java-diff-utils', 'java-diff-utils', '4.15')
      }
    }
  }
}
EOF
      run_gradle "$@" --refresh-dependencies --init-script "$tmp/classpath.gradle"
      return $?
    fi
    if (( delay == 60 )) &&
       grep -Fq "Build file '$(cd .. && pwd -P)/node_modules/@react-native/gradle-plugin/build.gradle.kts'" "$tmp/log" &&
       grep -Fq "could not resolve plugin artifact 'org.jetbrains.kotlin:kotlin-gradle-plugin:$version'" "$tmp/log"; then
      # The marker and its direct dependency can both hit the same outage.
      # Use Google's Central mirror first for that Kotlin release in RN's
      # included plugin build only. Keep Gradle verification and all other
      # repositories, versions and build arguments intact.
      echo "Retrying React Native's Kotlin $version plugin with the Maven Central mirror." >&2
      cat >> "$tmp/kotlin.gradle" <<EOF
gradle.beforeSettings { settings ->
  if (settings.settingsDir.toPath().endsWith('node_modules/@react-native/gradle-plugin')) {
    settings.pluginManagement.repositories.maven { repo ->
      repo.url = 'https://maven-central.storage-download.googleapis.com/maven2/'
      repo.content { filter ->
        filter.includeVersionByRegex('org[.]jetbrains[.]kotlin', '.+', java.util.regex.Pattern.quote('$version'))
      }
    }
  }
}
EOF
      run_gradle "$@"
      return $?
    fi
    if grep -Fq "could not resolve plugin artifact '$marker:2.3.21'" "$tmp/log"; then
      version=2.3.21
    elif grep -Fq "could not resolve plugin artifact '$marker:2.2.0'" "$tmp/log"; then
      version=2.2.0
    else
      return "$status"
    fi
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
