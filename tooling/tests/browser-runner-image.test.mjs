import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const workflows = new URL("../../.github/workflows/", import.meta.url);

function workflowJobs(source) {
  const jobs = source.split(/^jobs:\s*$/m)[1] ?? "";
  const headers = [...jobs.matchAll(/^  ([A-Za-z0-9_-]+):[^\S\n]*$/gm)];
  return headers.map((header, index) => ({
    id: header[1],
    body: jobs.slice(header.index, headers[index + 1]?.index),
  }));
}

test("Chromium jobs install dependency packages on a supported Ubuntu image", () => {
  const consumers = [];
  for (const filename of readdirSync(workflows).filter(name => /\.ya?ml$/.test(name))) {
    const source = readFileSync(new URL(filename, workflows), "utf8").replace(/\r\n/g, "\n");
    for (const { id, body } of workflowJobs(source)) {
      if (!/\b(?:install\s+--with-deps\s+chromium|install-chromium\.sh)\b/.test(body)) continue;
      // Non-Linux Playwright jobs have their own dependency contracts.
      if (!/^    runs-on:[^\n]*ubuntu-/m.test(body)) continue;
      const job = filename + "#" + id;
      assert.match(body, /^    runs-on: ubuntu-24\.04(?:\s*#.*)?$/m, job);
      consumers.push(job);
    }
  }

  // Keep both the public consumer gate and the release documentation check
  // in the test even if workflow syntax changes or one installer is removed.
  assert.ok(consumers.includes("browser.yml#chromium"));
  assert.ok(consumers.includes("browser.yml#packed-candidate"));
  assert.ok(consumers.includes("release-consumer.yml#consumer"));
  assert.ok(consumers.includes("release.yml#release"));
});
