import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {importSpecifiers} from '../../../tooling/import-specifiers.mjs';
test('package dependency scanner reads declarations without interpreting import/export UI copy',()=>{
 const source=`import {View} from 'react-native'; export {thing} from './thing.js'; const label='Choose file to import'; const props={label:"Export file", disabled:true}; import 'zustand';`;
 assert.deepEqual(importSpecifiers(source),['react-native','./thing.js','zustand']);
});

test("every export with a qnx target also names a marathon target ahead of react-native", () => {
  // Marathon's Metro config matches "marathon" and not "qnx"; without its own
  // key it falls through to "react-native" and loads the iOS/Android fork.
  // The target may differ (expo-controls' calendar has a Marathon fallback).
  const dirs = ["ui", "native-controls", "native-charts", "native-navigation", "reserved-regions", "expo-controls", "panes"];
  for (const dir of dirs) {
    const manifest = JSON.parse(readFileSync(new URL(`../../${dir}/package.json`, import.meta.url), "utf8"));
    for (const [subpath, conditions] of Object.entries(manifest.exports)) {
      if (!conditions || typeof conditions !== "object" || !("qnx" in conditions)) continue;
      assert.equal(typeof conditions.marathon, "string", `${manifest.name}${subpath.slice(1)} has no marathon target`);
      const keys = Object.keys(conditions);
      assert.ok(keys.indexOf("marathon") < keys.indexOf("react-native") || !keys.includes("react-native"), `${manifest.name}${subpath.slice(1)}: marathon must come before react-native`);
    }
  }
});
