// Retry only the pinned emulator dropping ADB at launch, before app interaction.
import { readFileSync, readdirSync, renameSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const serial = "emulator-5554";
export function offlineAtLaunch(commands, appId) {
  if (!Array.isArray(commands) || commands.length !== 3 || !appId) return false;
  const types = ["defineVariablesCommand", "applyConfigurationCommand", "launchAppCommand"];
  if (!commands.every((row, i) => row?.command && Object.keys(row.command).length === 1 &&
      row.command[types[i]] && row.metadata?.status === (i === 2 ? "FAILED" : "COMPLETED"))) return false;
  const launch = commands[2].command.launchAppCommand;
  return commands[0].command.defineVariablesCommand.env?.MAESTRO_DEVICE_UDID === serial &&
    commands[1].command.applyConfigurationCommand.config?.appId === appId &&
    launch.appId === appId && launch.clearState === true && launch.optional !== true &&
    commands[2].metadata.error?.message === 'Command failed (host:transport:' + serial + '): device offline';
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const flow = resolve("flow.yaml"), output = resolve("maestro");
  const appId = readFileSync(flow, "utf8").match(/^appId: ([\w.]+)$/m)?.[1];
  const run = () => spawnSync(process.argv[2], ["--device", serial, "test", flow, "--test-output-dir", output], { stdio: "inherit" }).status ?? 1;
  const status = run();
  if (status === 0) process.exit(0);
  const files = readdirSync(output, { recursive: true }).filter(file => file.endsWith("/commands.json"));
  if (files.length !== 1 || !offlineAtLaunch(JSON.parse(readFileSync(join(output, files[0]), "utf8")), appId)) process.exit(status);
  renameSync(output, resolve("maestro-initial-offline"));
  console.warn("ADB disconnected during launch. Retained original evidence. Waiting for the same emulator.");
  if (spawnSync("adb", ["-s", serial, "wait-for-device"], { timeout: 60000 }).status !== 0) process.exit(status);
  process.exit(run());
}
