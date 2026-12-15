// Run only inside the generated Android acceptance project. Stock AVDs
// otherwise prefer 10.0.2.2, bypassing the runners' adb reverse mapping.
import { readFileSync, writeFileSync } from "node:fs";
import { isMainModule } from "../library-components.mjs";

export function pointToReversedMetro(source) {
  const anchor = "super.onCreate()";
  if (!source.includes("package com.nyctron.instruments.example\n") ||
      source.split(anchor).length !== 2 || source.includes("debug_http_host") ||
      source.indexOf("loadReactNative(this)") < source.indexOf(anchor)) {
    throw new Error("Unexpected Android acceptance application template");
  }
  return source.replace(anchor, anchor + `
    if (BuildConfig.DEBUG) {
      getSharedPreferences(packageName + "_preferences", MODE_PRIVATE)
        .edit().putString("debug_http_host", "127.0.0.1:8081").apply()
    }`);
}

if (isMainModule(import.meta.url)) {
  const file = "app/src/main/java/com/nyctron/instruments/example/MainApplication.kt";
  writeFileSync(file, pointToReversedMetro(readFileSync(file, "utf8")));
}
