import test from "node:test";
import assert from "node:assert/strict";
import { assessWebParity } from "../web-parity.mjs";
const sha = "a".repeat(40);
const component = { id: "button", platforms: { web: { status: "supported" } } };
const receipt = { id: "button", candidate: sha, status: "passed", receipt: "browser-run/artifact", scenario: "keyboard activates button" };
test("historical web support does not count as v2 acceptance", () => {
  assert.equal(assessWebParity([component])[0].v2WebStatus, "missing evidence");
});
test("requires matching candidate and a behavioral receipt", () => {
  assert.equal(assessWebParity([component], [receipt], sha)[0].v2WebStatus, "passed");
  assert.equal(assessWebParity([component], [receipt], "b".repeat(40))[0].v2WebStatus, "missing evidence");
  assert.equal(assessWebParity([component], [{ ...receipt, scenario: "" }], sha)[0].v2WebStatus, "missing evidence");
});
test("rejects unknown or duplicate exposure identities", () => {
  assert.throws(() => assessWebParity([component, component]), /duplicate/);
  assert.throws(() => assessWebParity([component], [{ ...receipt, id: "missing" }], sha), /Unknown/);
});
