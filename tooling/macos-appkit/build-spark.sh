#!/usr/bin/env bash
# Preserve each npm transcript verbatim. Only a known transport failure cloning
# Spark's pinned DoubleConversion tag can switch the transport for one build.
set -euo pipefail
log=${1:?Supply the build transcript path}
test ! -e "$log"
if (set -o noclobber; npm run build > "$log" 2>&1); then
  exit 0
else
  status=$?
fi

url=https://github.com/google/double-conversion.git
known_transport_failure() {
  grep -Fq "fatal: unable to access '$url/': The requested URL returned error: 403" "$log" ||
    { grep -Fq "fatal: could not read Username for 'https://github.com': Device not configured" "$log" &&
      grep -Fq 'fatal: expected flush after ref listing' "$log"; }
}
if ! grep -Fq 'Installing DoubleConversion (1.1.6)' "$log" ||
   ! grep -F "git clone $url " "$log" | grep -Eq -- '--branch v1[.]1[.]6$' ||
   ! known_transport_failure ||
   ! grep -Fq 'Spark stopped: pod install failed' "$log"; then
  exit "$status"
fi

echo 'DoubleConversion clone failed. Verifying the same commit from GitHub codeload.' >&2
scratch=$(mktemp -d "${RUNNER_TEMP:?}/spark-pod.XXXXXXXX")
trap 'rm -rf "$scratch"' EXIT
mirror="$scratch/double-conversion"
commit=361924fb61c043627d4179e941a102d543f6efa0
archive="$scratch/source.tar.gz"
curl -fsS --retry 2 --max-time 90 -o "$archive" "https://codeload.github.com/google/double-conversion/tar.gz/$commit"
echo "5b10cd7e8a48ffd11393c1e74c85dc10842acb83be1386ff56f2df74edcfdc5c  $archive" | shasum -a 256 -c -
mkdir "$mirror"
tar -xzf "$archive" --strip-components 1 -C "$mirror"
git -C "$mirror" init -q
git -C "$mirror" -c core.autocrlf=false add -f -- .
test "$(git -C "$mirror" write-tree)" = d47d8b11b408390b052e862e1185fe8845f09761

# Restore the original shallow commit object (git cat-file commit v1.1.6).
# CocoaPods still clones v1.1.6 and sees the original upstream HEAD.
object=$(git -C "$mirror" hash-object -w -t commit --stdin <<'COMMIT'
tree d47d8b11b408390b052e862e1185fe8845f09761
parent 1a895d647b5412ae6bf0e0aeac5cc40d5dc7e421
author Florian Loitsch <florian@loitsch.com> 1406379465 +0200
committer Florian Loitsch <florian@loitsch.com> 1406379556 +0200

error can shift more than 32 bits.

See issue 47.
COMMIT
)
test "$object" = "$commit"
echo "$commit" > "$mirror/.git/shallow"
git -C "$mirror" tag v1.1.6 "$commit"
# Add one process-local rewrite without dropping existing runner settings.
count=${GIT_CONFIG_COUNT:-0}
export "GIT_CONFIG_KEY_$count=url.file://$mirror.insteadOf"
export "GIT_CONFIG_VALUE_$count=$url"
export GIT_CONFIG_COUNT=$((count + 1))
mv "$log" "$log.initial"
set -o noclobber
npm run build > "$log" 2>&1
