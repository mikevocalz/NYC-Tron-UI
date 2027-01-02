import assert from "node:assert/strict";
import test from "node:test";
import { createStreamingParser } from "@openuidev/lang-core";
import { createTronPrompt, isAllowedAction, isValidCompletedResponse, MAX_RESPONSE_CHARS, tronSchemaLibrary } from "../src/schema.ts";

const chunks = [
  'root = Root([heading, summary, next])\n',
  'heading = Text("Practice summary")\n',
  'summary = Card("This week", [result, status])\n',
  'result = Metric("Lessons", "',
  '7")\n',
  'status = Badge("On track", "success")\n',
  'next = ActionButton("Review practice", "review-practice")\n',
];
const program = chunks.join("");
const parser = () => createStreamingParser(tronSchemaLibrary.toJSONSchema(), "Root");

test("real upstream parser resolves components progressively and agrees with one-shot output", () => {
  const stream = parser();
  const roots = chunks.map((chunk, index) => stream.push(chunk, index === chunks.length - 1).root);
  assert.equal(roots[1].props.children[0].typeName, "Text");
  assert.equal(roots[2].props.children[1].typeName, "Card");
  assert.deepEqual(roots.at(-1), parser().push(program, true).root);
  assert.equal(isValidCompletedResponse(program), true);
});

test("fragmented characters, including surrogate pairs, recover at completion", () => {
  const source = 'root = Root([Text("Hello 🌍")])';
  const stream = parser();
  for (const char of source.split("")) stream.push(char);
  assert.deepEqual(stream.getResult(true).root, parser().push(source, true).root);
  assert.equal(isValidCompletedResponse(source), true);
});

test("unknown components, incomplete output, runtime queries, state and unresolved references are rejected", () => {
  for (const source of [
    'root = Root([Unknown("x")])',
    'root = Root([Text("unfinished")',
    'root = Root([unknown])',
    'root = Root([Text(42)])',
    'root = Root([Text("ok")])\nq = Query("remote")',
    'root = Root([Text("ok")])\nm = Mutation("remote")',
    '$x = "name"\nroot = Root([Text($x)])',
    '',
  ]) assert.equal(isValidCompletedResponse(source), false, source);
});

test("completed program constraints enforce lengths, depth and action ID syntax", () => {
  const tooMany = Array.from({length: 25}, () => 'Text("x")').join(",");
  for (const source of [
    'root = Root([Text("' + "x".repeat(2001) + '")])',
    'root = Root([ActionButton("Go", "https://example.com")])',
    'root = Root([' + tooMany + '])',
    'root = Root([' + "x".repeat(MAX_RESPONSE_CHARS) + '])',
    'root = Root([Card("Nested", [Card("Nested", [])])])',
  ]) assert.equal(isValidCompletedResponse(source), false, source.slice(0, 100));
});

test("action IDs are host-allowlisted and never dispatch while streaming", () => {
  assert.equal(isAllowedAction("review-practice", ["review-practice"], false), true);
  assert.equal(isAllowedAction("review-practice", ["review-practice"], true), false);
  assert.equal(isAllowedAction("review-practice", [], false), false);
  assert.equal(isAllowedAction("https://evil.example", ["https://evil.example"], false), false);
  assert.equal(isAllowedAction({id:"review-practice"}, ["review-practice"], false), false);
});

test("prompt is generated from shared component schema; invalid IDs are filtered", () => {
  const prompt = createTronPrompt(["review-practice", "https://evil.example"]);
  assert.match(prompt, /ActionButton/);
  assert.match(prompt, /review-practice/);
  assert.doesNotMatch(prompt, /evil\.example/);
  assert.match(createTronPrompt(), /no host actions are available/);
});
