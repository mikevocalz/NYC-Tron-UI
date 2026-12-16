import test from "node:test";
import assert from "node:assert/strict";
import { findHostSpecifiers } from "../host-import-inventory.mjs";
test("reports native, Expo, web and Nitro import candidates without treating React as a host", () => {
  const source = "import { View } from 'react-native'; export * from '@expo/ui'; import('nitro-ui-renderer'); require('react-native-web'); import { useRef } from 'react';";
  assert.deepEqual(findHostSpecifiers(source), ["@expo/ui", "nitro-ui-renderer", "react-native", "react-native-web"]);
});
test("deduplicates and accepts package subpaths", () => {
  assert.deepEqual(findHostSpecifiers("import 'react-native-gesture-handler'; import x from 'expo-file-system/legacy'; import 'react-native-gesture-handler';"), ["expo-file-system/legacy", "react-native-gesture-handler"]);
});
