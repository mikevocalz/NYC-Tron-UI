// A cold API 35 emulator took 367 seconds to boot after a slow Gradle build.
// Keep each runner's child-process checks and require the same serial to boot.
export function waitForAndroidBoot({ waitFor, run, adb, serial }) {
  return waitFor(() => run(adb, ["-s", serial, "shell", "getprop", "sys.boot_completed"],
    { optional: true, timeout: 10000 }).trim() === "1", "Android boot", 600000);
}
