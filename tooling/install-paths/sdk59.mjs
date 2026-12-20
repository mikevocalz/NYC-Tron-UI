import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Both templates at 59.0.5 use RN 0.89.1. An unqualified template follows
// npm's latest tag, which can point to another SDK.
export function expoTemplate(kind) {
  if (kind === "new") return "blank-typescript@59.0.5";
  if (kind === "existing") return "default@59.0.5";
  throw new Error("Unknown Expo install path " + kind);
}

export function verifyExpo59(dir, modules = ["expo"]) {
  for (const name of modules) {
    const { version } = JSON.parse(readFileSync(join(dir, "node_modules", name, "package.json"), "utf8"));
    if (!/^59\.\d+\.\d+$/.test(version)) throw new Error("Expected SDK 59 for " + name + ", found " + version);
  }
}

// The CI simulator builds an xcworkspace. Select CocoaPods in app config
// before prebuild, after recording what the package install changed.
export function selectIosPods(dir) {
  verifyExpo59(dir);
  const file = join(dir, "app.json");
  const config = JSON.parse(readFileSync(file, "utf8"));
  config.expo.ios = { ...config.expo.ios, useCocoaPods: true };
  writeFileSync(file, JSON.stringify(config, null, 2) + "\n");
}
