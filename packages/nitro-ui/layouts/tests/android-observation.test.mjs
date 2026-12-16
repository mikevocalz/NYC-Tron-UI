import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = readFileSync(new URL("../android/src/main/java/com/margelo/nitro/nyctron/layouts/HybridReservedRegions.kt", import.meta.url), "utf8");

test("Android fold cleanup releases the original adapter and ignores queued callbacks", () => {
  // The one-shot query may create another adapter. The live stream must retain its own.
  const stop = source.slice(source.indexOf("private fun stopObserving()"), source.indexOf("companion object"));
  assert.doesNotMatch(stop, /WindowInfoTrackerCallbackAdapter\(/);
  assert.match(source, /if \(observation === this\) listeners\.emit/);
  assert.match(source, /observation = next\s+next\.adapter\.addWindowLayoutInfoListener\(activity, activity\.mainExecutor, next\.consumer\)/);
  assert.match(stop, /val previous = observation \?: return\s+observation = null\s+previous\.adapter\.removeWindowLayoutInfoListener\(previous\.consumer\)/);
});
