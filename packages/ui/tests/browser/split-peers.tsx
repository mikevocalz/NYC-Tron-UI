// This fixture has no Expo app or native driver. Supply the peer boundary
// only. Column selection, layout, events and dismissal come from the package.
import React from "react";
import { Text, View } from "react-native";
export const router = { canGoBack: () => false };
export function Slot() { return <Text>Active route</Text>; }
export const SplitView = Object.assign(() => null, {
  Column: () => null, Content: () => null, Inspector: () => null,
});
export const SafeAreaView = View;
export const SafeAreaProvider = View;
export const Stack = {};
export const OrientationLock = {};
export function getPlatformOrientationLockAsync() { throw Error("Unexpected orientation request"); }
export const lockPlatformAsync = getPlatformOrientationLockAsync;
export const lockAsync = getPlatformOrientationLockAsync;
