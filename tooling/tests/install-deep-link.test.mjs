import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const flow = fileURLToPath(new URL("../install-paths/flow.mjs", import.meta.url));
for (const platform of ["ios", "android"]) for (const path of ["existing", "new"]) {
  test(path + " " + platform + " install waits for the real button and verifies a single press", () => {
    const yaml = execFileSync(process.execPath, [flow, "com.example.app", path, "app", platform], { encoding: "utf8" });
    const systemPrompt = path === "existing" && platform === "ios";
    assert.equal(yaml.split('- openLink: "app://tron"').length - 1, Number(path === "existing"));
    assert.equal(yaml.split('- tapOn: "Open"').length - 1, Number(systemPrompt));
    assert.equal(yaml.split("timeout: 180000").length - 1, Number(systemPrompt));
    assert.ok(yaml.includes("id: tron-button\n    timeout: " + (systemPrompt ? 180000 : 60000)));
    assert.match(yaml, /- tapOn:\n    id: tron-button\n- assertVisible: "Pressed 1 times"/);
    assert.doesNotMatch(yaml, /optional:|retry:|tapOn: "Tron"/);
  });
}
