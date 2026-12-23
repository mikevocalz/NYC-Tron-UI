// Why a `maestro test` session failed, read from the files that session wrote.
//
// Maestro 2.12.1 prints a failed flow's reason on stdout only when one of the
// flow's commands failed. When the flow aborts outside a command, it prints
// the bare "[Failed] <flow> (<duration>)" line: Orchestra.runFlow rethrows a
// DeviceConnectionException (the iOS XCTest runner's HTTP socket died) and
// raises MaestroException.AppCrash when the app ended on a fault signal, and
// TestSuiteInteractor then shows `debugOutput.exception?.message` of an empty
// FlowDebugOutput. The reason still reaches the JUnit report, commands.json
// and the debug maestro.log, which CI only keeps as an artifact. This reads
// them back so the job log itself names the cause, with the runner's own
// xcodebuild output and simulator termination record when it went away. Pinned source:
// https://github.com/mobile-dev-inc/Maestro/blob/67d8a677029261fa424a45a10d08eacd6aa0deed/maestro-cli/src/main/java/maestro/cli/runner/TestSuiteInteractor.kt
// https://github.com/mobile-dev-inc/Maestro/blob/67d8a677029261fa424a45a10d08eacd6aa0deed/maestro-orchestra/src/main/java/maestro/orchestra/Orchestra.kt
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";

const LIMIT = 1500, LOG_LINES = 12;
const clip = (value, limit = LIMIT) => {
  const text = String(value ?? "").trim();
  return text.length > limit ? text.slice(0, limit) + " [...]" : text;
};
const entities = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'" };
const unescapeXml = value => value.replace(/&(?:#(\d+)|#x([\da-f]+)|(amp|lt|gt|quot|apos));/gi,
  (_, decimal, hex, name) => decimal ? String.fromCodePoint(Number(decimal)) : hex ? String.fromCodePoint(parseInt(hex, 16)) : entities[name.toLowerCase()]);

/** The JUnit <failure> text, or undefined when the report has none. */
export function junitFailure(xml) {
  const match = /<failure\b([^>]*?)(?:\/>|>([\s\S]*?)<\/failure>)/.exec(String(xml ?? ""));
  if (!match) return undefined;
  const message = /\bmessage=(["'])([\s\S]*?)\1/.exec(match[1])?.[2];
  const body = match[2]?.replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, "$1");
  const text = unescapeXml(message ?? body ?? "").trim();
  return text || undefined;
}

function describe(entry) {
  const [name] = Object.keys(entry?.command ?? {});
  if (!name) return "unknown command";
  const body = entry.command[name] ?? {};
  const selector = body.selector ?? body.element ?? body.condition?.visible ?? body.condition?.notVisible ?? body.elementSelector;
  const target = selector?.textRegex ?? selector?.idRegex ?? body.text ?? body.appId;
  return name + (target ? " " + JSON.stringify(target) : "");
}

/** Failed and interrupted commands, in order, plus the last one that completed. */
export function commandOutcome(commands) {
  if (!Array.isArray(commands)) return undefined;
  const ordered = [...commands].sort((left, right) =>
    (left?.metadata?.sequenceNumber ?? 0) - (right?.metadata?.sequenceNumber ?? 0));
  const failed = ordered.filter(entry => entry?.metadata?.status === "FAILED").map(entry => ({
    sequence: entry.metadata.sequenceNumber, command: describe(entry), error: clip(entry.metadata.error?.message, 600) || undefined,
  }));
  // A command a DeviceConnectionException left unfinished keeps its RUNNING status.
  const interrupted = ordered.filter(entry => entry?.metadata?.status === "RUNNING")
    .map(entry => ({ sequence: entry.metadata.sequenceNumber, command: describe(entry) }));
  const completed = ordered.filter(entry => entry?.metadata?.status === "COMPLETED").at(-1);
  return { failed, interrupted,
    ...(completed ? { lastCompleted: { sequence: completed.metadata.sequenceNumber, command: describe(completed) } } : {}) };
}

const REASON = /Failed to complete flow|DeviceUnreachableException|[Uu]nreachable|AppCrash|App crashed|AppNotRunning|IOSDriverTimeoutException|CommandFailed|XCUITestServerError|Connection refused|SocketTimeoutException/;
/** The debug log's lines that name why the flow stopped, latest last. */
export function logReasons(log) {
  const lines = String(log ?? "").split(/\r?\n/);
  const picked = [];
  lines.forEach((line, index) => {
    if (!REASON.test(line)) return;
    picked.push(clip(line, 400));
    // The exception class and message follow "Failed to complete flow".
    if (/Failed to complete flow/.test(line) && lines[index + 1]?.trim()) picked.push(clip(lines[index + 1], 400));
  });
  return [...new Set(picked)].slice(-LOG_LINES);
}

// How the XCTest runner itself ended. xcodebuild's own output for the runner
// (Maestro writes it to xctest_runner_<date>.log in the debug directory) says
// whether the test runner exited, crashed or was restarted; the simulator log
// records runningboardd's "termination reported by launchd (<domain>, <code>,
// <signal>)" for the runner app's process.
const RUNNER_BUNDLE = "dev.mobile.maestro-driver-iosUITests.xctrunner";
const RUNNER_LINE = /error|fail|crash|exit|terminat|signal|restart|interrupt|lost connection|cancel|killed/i;
/** xcodebuild's lines about the runner ending, latest last. */
export function runnerLogReasons(log) {
  return String(log ?? "").split(/\r?\n/).filter(line => line.trim() && RUNNER_LINE.test(line))
    .map(line => clip(line, 400)).slice(-LOG_LINES);
}
/** The simulator's records of the runner app's process ending, latest last. */
export function runnerTerminations(simulatorLog) {
  return String(simulatorLog ?? "").split(/\r?\n/).filter(line => line.includes(RUNNER_BUNDLE) &&
    /termination|exited|jetsam|killed|crash|signal/i.test(line)).map(line => clip(line, 400)).slice(-LOG_LINES);
}

/** Classify the failure from what Maestro wrote; "unknown" when nothing says. */
export function summarizeMaestroFailure({ junit, commands, log, runnerLog, simulatorLog } = {}) {
  const failure = junit === undefined ? undefined : junitFailure(junit);
  const outcome = commandOutcome(commands);
  const reasons = logReasons(log);
  const runner = runnerLogReasons(runnerLog), terminations = runnerTerminations(simulatorLog);
  const text = [failure ?? "", ...reasons].join("\n");
  const kind = /DeviceUnreachableException|became unreachable/.test(text) ? "xctest-runner-unreachable"
    : /App crashed|AppCrash/.test(text) ? "app-crash"
    : /AppNotRunning|app is not running/i.test(text) ? "app-not-running"
    : outcome?.failed.length ? "command-failed"
    : "unknown";
  return { kind, ...(failure ? { junitFailure: clip(failure) } : {}), ...(outcome ? { commands: outcome } : {}),
    ...(reasons.length ? { maestroLog: reasons } : {}), ...(runner.length ? { xctestRunnerLog: runner } : {}),
    ...(terminations.length ? { runnerTerminations: terminations } : {}) };
}

/** Human-readable lines for an error message. */
export function formatMaestroFailure(summary) {
  const lines = ["Maestro failure: " + summary.kind];
  if (summary.junitFailure) lines.push("JUnit failure: " + summary.junitFailure);
  for (const entry of summary.commands?.failed ?? []) lines.push("Failed command #" + entry.sequence + ": " + entry.command + (entry.error ? " -> " + entry.error : ""));
  for (const entry of summary.commands?.interrupted ?? []) lines.push("Unfinished command #" + entry.sequence + ": " + entry.command);
  if (summary.commands?.lastCompleted) lines.push("Last completed command #" + summary.commands.lastCompleted.sequence + ": " + summary.commands.lastCompleted.command);
  for (const line of summary.maestroLog ?? []) lines.push("maestro.log: " + line);
  for (const line of summary.xctestRunnerLog ?? []) lines.push("xctest runner: " + line);
  for (const line of summary.runnerTerminations ?? []) lines.push("simulator: " + line);
  return lines.join("\n");
}

function files(directory) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory()
    ? files(join(directory, entry.name)) : [join(directory, entry.name)]);
}

/** Read one flow session's report, commands and debug log from its directory. Never throws. */
export function readMaestroFailure(directory, junitPath) {
  const read = (file, parse) => { try { return parse(readFileSync(file, "utf8")); } catch { return undefined; } };
  const all = files(directory);
  const commandFiles = all.filter(file => /^commands(?:-.*)?\.json$/.test(basename(file)));
  const text = name => all.filter(file => name.test(basename(file))).sort().map(file => read(file, value => value) ?? "").join("\n");
  return summarizeMaestroFailure({
    junit: existsSync(junitPath) ? read(junitPath, value => value) : undefined,
    commands: commandFiles.length === 1 ? read(commandFiles[0], JSON.parse) : undefined,
    log: text(/^maestro\.log$/), runnerLog: text(/^xctest_runner_.*\.log$/), simulatorLog: text(/^device-simulator\.log$/),
  });
}
