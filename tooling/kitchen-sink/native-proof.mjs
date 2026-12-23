import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMainModule, sourceFingerprint } from '../library-components.mjs';
import { MAESTRO, requirePassedFlow } from '../native/ui-evidence.mjs';
import { isExpoNoteTransportLoss, isInitialKitchenAndroidOffline, isKitchenAndroidFieldTapOffline, isRouteDraftTransportLoss, kitchenAndroidTransport } from './android-transport.mjs';
import { flowClearsAppFirst, withLaunchPermissions } from './android-session.mjs';
import { isInitialXCTestDisconnect, isXCTestBootstrapCrash } from './ios-transport.mjs';
import { requireKitchenIosExecutionTarget } from './ios-execution-target.mjs';
import { APP_ID, COMPONENT_CONTRACTS, MODES, importFor } from './contracts.mjs';
import { nativeFlow } from './native-flow.mjs';
import { ROUTE_ALERT_SCREENSHOTS, routeAlertNativeFlow } from './native-flow-route-alert.mjs';
import { decodePng } from '../app-identity/png.mjs';
import { verifySheetPositions } from './android-sheet-geometry.mjs';
import { sheetFrames, sheetScreenshots, sheetDialogNativeFlow } from './native-flow-sheet-dialog.mjs';
import { prepareKitchenIos } from './prepare-ios.mjs';
import { sha256, verifyInstalledConsumer } from './prepare-consumer.mjs';
import { KITCHEN_FLOW_TIMEOUT_MS, maestroEnvironment, verifyMaestroVersion } from './maestro-version.mjs';
import { IOS_DRIVER_RUNNER_BUNDLE, releaseIosDriver } from '../native/ios-driver-session.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const files = directory => readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? files(join(directory, entry.name)) : [join(directory, entry.name)]);
export function maestroFlowArguments({ device, platform, junit, directory, flow }) {
  return ['--device', device, '--platform', platform, '--no-ansi', 'test',
    // iOS gets Maestro's default fresh XCTest-driver installation each mode.
    ...(platform === 'ios' ? [] : ['--no-reinstall-driver']), '--format', 'junit', '--output', junit,
    '--test-output-dir', join(directory, 'artifacts'), '--debug-output', join(directory, 'debug'), flow];
}
/** Maestro's console output names only the failed flow. The JUnit failure
 * message, the per-command record and the debug log say which command failed
 * and why. Maestro writes the debug files into a timestamped folder under
 * --debug-output, so search the whole folder rather than one fixed path. */
export function printFlowFailure({ label, junit, debug }, write = text => process.stderr.write(text)) {
  const section = (name, text) => write(`--- ${label} ${name} ---\n${text}\n`);
  try { section('report.xml', readFileSync(junit, 'utf8').split('\n').slice(-40).join('\n')); } catch {}
  let found = [];
  try { found = files(debug); } catch {}
  for (const path of found.filter(file => /commands-.*\.json$/.test(file))) {
    let commands;
    try { commands = JSON.parse(readFileSync(path, 'utf8')); } catch (error) { section(`${relative(debug, path)} (unreadable)`, String(error)); continue; }
    const lines = (Array.isArray(commands) ? commands : []).map((entry, index) => {
      const command = Object.entries(entry?.command ?? {}).find(([, value]) => value)?.[0] ?? 'unknown';
      const meta = entry?.metadata ?? {};
      const error = meta.error?.message ?? meta.error?.localizedMessage;
      return `${index + 1}. ${command} ${meta.status ?? 'NO STATUS'}${meta.duration === undefined ? '' : ` ${meta.duration}ms`}${error ? ` error: ${String(error).slice(0, 2000)}` : ''}`;
    });
    section(`${relative(debug, path)} (last 25 commands)`, lines.slice(-25).join('\n'));
  }
  const logs = found.filter(file => file.endsWith('maestro.log'));
  if (!logs.length) section('debug output', found.length ? 'no maestro.log; files: ' + found.map(file => relative(debug, file)).slice(0, 30).join(', ') : 'no debug files');
  for (const path of logs) section(`debug ${relative(debug, path)} (last 80 lines)`, readFileSync(path, 'utf8').split('\n').slice(-80).join('\n'));
}
/**
 * One Maestro XCTest runner at a time on the hosted iOS simulator.
 *
 * Every iOS kitchen stage is its own `maestro test` process with Maestro's
 * default driver reinstall, and each picks a new random driver port. Maestro
 * 2.12.1 never stops an earlier session's runner when it starts (its
 * pre-start uninstall only probes the new port), and its exit cleanup stops
 * the `xcodebuild test-without-building` process only if its own runner still
 * answers at that moment, and then only with a SIGTERM it does not wait for
 * (LocalXCTestInstaller.uninstall/close; see tooling/native/ios-driver-session.mjs
 * for the pinned source). One job runs six such sessions on one simulator
 * (two import modes, route-alert, sheet-dialog, two Expo 59 UI modes), so a
 * runner left behind by any of them sits beside the next session's runner.
 * The harness therefore stops the Maestro runner xcodebuild sessions for the
 * selected simulator and terminates the runner app before and after every
 * iOS session, and keeps what it found. Hosted macOS CI only: local simulator
 * control stays Argent-owned.
 */
export function hostedIosDriverRelease(device, { platform = process.platform, env = process.env, spawn = spawnSync } = {}) {
  if (platform !== 'darwin' || env.GITHUB_ACTIONS !== 'true' || !env.RUNNER_TEMP) return undefined;
  return releaseIosDriver({ deviceId: device,
    list: () => {
      const listed = spawn('ps', ['-axww', '-o', 'pid=,command='], { encoding: 'utf8', timeout: 15000, maxBuffer: 8 * 1024 * 1024 });
      if (listed.error || listed.status !== 0) throw new Error('ps failed: ' + (listed.error?.code ?? listed.status));
      return listed.stdout;
    },
    // Fails when the runner is not running, which leaves nothing to terminate.
    terminateRunner: () => {
      const result = spawn('xcrun', ['simctl', 'terminate', device, IOS_DRIVER_RUNNER_BUNDLE], { encoding: 'utf8', timeout: 60000 });
      return !result.error && result.status === 0;
    } });
}
const describeRelease = entry => `iOS driver release ${entry.label} attempt ${entry.attempt} ${entry.phase}: ` +
  `${entry.found.length} leftover runner xcodebuild session(s)${entry.found.length ? ' [' + entry.found.join(', ') + ']' : ''}, ` +
  `${entry.forced.length} forced, runner app ${entry.runnerTerminated ? 'terminated' : 'not running'}, ${entry.elapsedMs} ms\n`;
function writeReadiness(transport, output, recover) {
  const evidence = {};
  try { transport.ready(evidence, recover); }
  catch (error) { evidence.status = 'failed'; evidence.error = error.message; throw error; }
  finally { writeFileSync(output, JSON.stringify(evidence, null, 2) + '\n'); }
}

/** The settled-transport gate before each Android session (android-session.mjs), kept beside the stage. */
function writeSettle(transport, output, { label, attempt, clearApp, write }) {
  const evidence = {};
  try {
    transport.settle(evidence, { clearApp });
    // Granted explicitly on the clearing launchApp so Maestro does not pull the APK.
    if (clearApp && transport.launchPermissions) evidence.launchPermissions = transport.launchPermissions();
    write(`Android session ${label} attempt ${attempt}: transport ${evidence.stableTransportId ?? '?'} stayed app-ready ${evidence.stableForMs} ms ` +
      `after ${evidence.elapsedMs} ms (clears ${evidence.clears}, clear disruptions ${evidence.clearDisruptions}, offline ${evidence.offlineSeen}, ` +
      `reconnects ${evidence.reconnects}, transport changes ${evidence.transportChanges})` +
      (evidence.launchPermissions ? `; launchApp grants ${evidence.launchPermissions.length} requested permissions without Maestro's APK pull` : '') + '\n');
    return evidence;
  } catch (error) {
    if (evidence.status !== 'failed') { evidence.status = 'failed'; evidence.error = error.message; }
    throw error;
  } finally {
    for (const event of evidence.events ?? []) if (event.event === 'lost' || event.event === 'reconnect' || (event.event === 'clear' && !event.ok)) {
      write(`Android session ${label} attempt ${attempt} ${event.event} at ${event.atMs} ms: ${JSON.stringify(event)}\n`);
    }
    writeFileSync(output, JSON.stringify(evidence, null, 2) + '\n');
  }
}

const json = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
const evidenceFiles = (directory, path) => files(path).sort().map(file => ({
  path: relative(directory, file), sha256: sha256(readFileSync(file)),
}));

/** Keeps the original failed attempt separate; the canonical stage must still pass in full. */
export function runMaestroFlow({ device, platform, directory, maestro, source, label, transport, appId = APP_ID, spawn = spawnSync,
  releaseDriver = hostedIosDriverRelease, write = text => process.stderr.write(text) }) {
  if (transport?.appId && transport.appId !== appId) throw new Error('Unexpected Android transport application');
  // Beside the stage directory, so a renamed failed attempt keeps its own
  // files and the iOS recovery evidence checks see only Maestro's output.
  const releases = directory + '-ios-driver-releases.jsonl';
  let attempts = 0;
  const release = (attemptNumber, phase) => {
    if (platform !== 'ios') return;
    const record = releaseDriver(device);
    if (!record) return;
    const entry = { label, attempt: attemptNumber, phase, ...record };
    appendFileSync(releases, JSON.stringify(entry) + '\n');
    write(describeRelease(entry));
  };
  const attempt = () => {
    const number = ++attempts;
    // Before the session too: the stage before this one may be another process.
    release(number, 'before');
    mkdirSync(directory);
    if (transport) writeReadiness(transport, join(directory, 'android-readiness.json'), false);
    let launchPermissions;
    if (platform === 'android' && transport?.settle) {
      ({ launchPermissions } = writeSettle(transport, join(directory, 'android-session.json'), { label, attempt: number, clearApp: flowClearsAppFirst(source), write }));
    }
    const flow = join(directory, 'flow.yaml'), junit = join(directory, 'report.xml');
    writeFileSync(flow, launchPermissions ? withLaunchPermissions(source, launchPermissions) : source);
    const command = maestroFlowArguments({ device, platform, junit, directory, flow });
    const debug = join(directory, 'debug');
    const result = spawn(maestro, command, { cwd: directory, encoding: 'utf8', timeout: KITCHEN_FLOW_TIMEOUT_MS, maxBuffer: 32 * 1024 * 1024, env: maestroEnvironment() });
    try { release(number, 'after'); }
    catch (error) {
      // Keep the session's own failure when both fail; a passing session
      // cannot hand a simulator in an unknown state to the next stage.
      if (!result.error && result.status === 0) throw error;
      write(`iOS driver release ${label} attempt ${number} after failed: ${error?.message ?? error}\n`);
    }
    const log = join(directory, 'maestro.log');
    const maestroLog = (result.stdout ?? '') + (result.stderr ?? '') + `\nExit code: ${result.status}\n`;
    writeFileSync(log, maestroLog);
    if (platform === 'android' && transport?.diagnose && (result.error || result.status !== 0)) {
      // Context for the job log only; recovery decisions never read it.
      try {
        const text = transport.diagnose();
        writeFileSync(join(directory, 'android-diagnostics.txt'), text);
        write(`--- ${label} android diagnostics (attempt ${number}) ---\n` + text.split('\n').slice(-170).join('\n') + '\n');
      } catch (error) { write(`${label} android diagnostics unavailable: ${error?.message ?? error}\n`); }
    }
    return { flow, junit, log, result, maestroLog, debug };
  };
  const failed = attempt => attempt.result.error || attempt.result.status !== 0;
  const report = attempt => {
    process.stderr.write(`--- ${label} maestro.log (last 80 lines) ---\n` + attempt.maestroLog.split('\n').slice(-80).join('\n') + '\n');
    printFlowFailure({ label, junit: attempt.junit, debug: attempt.debug });
  };
  const finish = attempt => {
    if (failed(attempt)) {
      report(attempt);
      throw new Error(`${label} flow failed: ${attempt.result.error?.message ?? attempt.result.status}`);
    }
    const junitText = readFileSync(attempt.junit, 'utf8');
    const verdict = requirePassedFlow(junitText);
    const executionTarget = platform === 'ios' ? requireKitchenIosExecutionTarget(junitText, device) : undefined;
    return { flow: attempt.flow, junit: attempt.junit, log: attempt.log, verdict, executionTarget };
  };
  const initial = attempt();
  if (!failed(initial)) return finish(initial);
  if (platform === 'ios' && appId === APP_ID) {
    let reason;
    try {
      const logs = files(initial.debug).filter(path => basename(path) === 'maestro.log');
      if (logs.length === 1) {
        const debug = readFileSync(logs[0], 'utf8');
        const entries = files(directory);
        if (entries.includes(initial.junit)) {
          if (isInitialXCTestDisconnect({ device, result: initial.result, junit: readFileSync(initial.junit, 'utf8'), debug })) {
            reason = 'xctest-disconnected-before-launch';
          }
        } else {
          // Only our flow and CLI log, the debug log and one XCTest log may
          // exist. A command timeline, screenshot or any other output vetoes recovery.
          const extra = entries.filter(path => ![initial.flow, initial.log, logs[0]].includes(path));
          if (extra.length === 1 && extra[0].startsWith(join(directory, 'artifacts') + sep) &&
              /^xctest_runner_\d{4}-\d{2}-\d{2}_\d{6}\.log$/.test(basename(extra[0])) &&
              isXCTestBootstrapCrash({ device, ...initial, debug, runner: readFileSync(extra[0], 'utf8') })) {
            reason = 'xctest-runner-crashed-before-session';
          }
        }
      }
    } catch {} // Incomplete evidence cannot authorize a retry.
    if (!reason) return finish(initial);
    report(initial);
    const original = directory + (reason === 'xctest-disconnected-before-launch' ? '-initial-xctest-disconnect' : '-initial-xctest-bootstrap-failure');
    renameSync(directory, original);
    const transportRecovery = directory + '-ios-transport.json';
    json(transportRecovery, { device, reason, initial: evidenceFiles(dirname(directory), original) });
    // A fresh Maestro process reinstalls its XCTest driver on the same UDID.
    // finish validates the complete, independent second result, with no loop.
    return { ...finish(attempt()), transportRecovery };
  }
  if (platform !== 'android' || !transport) return finish(initial);

  let reason;
  try {
    const logs = files(initial.debug).filter(path => basename(path) === 'maestro.log');
    if (logs.length === 1) {
      const observed = { result: initial.result, junit: readFileSync(initial.junit, 'utf8'), debug: readFileSync(logs[0], 'utf8') };
      if (isInitialKitchenAndroidOffline(observed, appId)) reason = 'adb-offline-at-initial-launch';
      else if (appId === APP_ID) {
        const timelines = files(join(directory, 'artifacts')).filter(path => basename(path) === 'commands.json');
        if (timelines.length === 1) {
          const evidence = { ...observed, commands: JSON.parse(readFileSync(timelines[0], 'utf8')) };
          if (isKitchenAndroidFieldTapOffline(evidence)) reason = 'adb-offline-during-field-tap';
          else if (label === 'expo59-ui/android/direct' && isExpoNoteTransportLoss(evidence)) reason = 'adb-lost-during-expo-note';
          else if (label === 'android/route-alert' && source === routeAlertNativeFlow('android')) {
            const logcat = readFileSync(join(dirname(timelines[0]), 'logs', 'device-logcat.txt'), 'utf8');
            if (isRouteDraftTransportLoss({ ...evidence, logcat })) reason = 'adb-stream-lost-during-route-draft';
          }
        }
      }
    }
  } catch {} // Missing or unreadable evidence is not a transport diagnosis.
  if (!reason) return finish(initial);

  report(initial);
  const parent = dirname(directory), original = directory + '-initial-transport-failure';
  const recoveryLog = directory + '-android-reconnect.json', transportRecovery = directory + '-android-transport.json';
  renameSync(directory, original);
  const recovery = { device, reason, status: 'recovering',
    initial: evidenceFiles(parent, original), readiness: relative(parent, recoveryLog) };
  try {
    writeReadiness(transport, recoveryLog, true);
    recovery.status = 'retrying';
    const result = finish(attempt());
    recovery.status = 'retry-passed';
    return { ...result, transportRecovery };
  } catch (error) {
    recovery.status = recovery.status === 'retrying' ? 'retry-failed' : 'readiness-failed';
    recovery.error = error.message;
    throw error;
  } finally {
    recovery.readinessSha256 = sha256(readFileSync(recoveryLog));
    json(transportRecovery, recovery);
  }
}

function screenshot(directory, name) {
  const images = files(directory).filter(file => basename(file) === `${name}.png`);
  const image = images[0];
  if (images.length !== 1 || readFileSync(image).subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') {
    throw new Error('Missing or ambiguous current-stage native screenshot: ' + name);
  }
  return image;
}

/** Reuse only the pinned simulator that already passed both flows for this install. */
export function priorKitchenIosDevice(proof, candidate) {
  const receipt = JSON.parse(readFileSync(join(proof, 'ios.json'), 'utf8'));
  if (receipt.kind !== 'nyc-tron-library-render-evidence' || receipt.platform !== 'ios' ||
      receipt.status !== 'passed' || JSON.stringify(receipt.candidate) !== JSON.stringify(candidate)) {
    throw new Error('Prior iOS proof must pass for this exact installed candidate');
  }
  const read = path => {
    const descriptors = receipt.artifacts.filter(artifact => artifact.path === path);
    const bytes = readFileSync(join(proof, path));
    if (descriptors.length !== 1 || descriptors[0].sha256 !== sha256(bytes)) throw new Error('Prior iOS proof artifact differs: ' + path);
    return bytes.toString('utf8');
  };
  const summary = JSON.parse(read('ios-results.json'));
  if (summary.status !== 'passed' || summary.platform !== 'ios' || !Array.isArray(summary.stages) || summary.stages.length !== MODES.length) {
    throw new Error('Prior iOS proof must contain both original import flows');
  }
  let device;
  for (const [index, mode] of MODES.entries()) {
    const stage = summary.stages[index], path = `${mode}/report.xml`;
    if (stage.importMode !== mode || stage.report !== path) throw new Error('Prior iOS proof mode or report differs: ' + mode);
    const xml = read(path);
    requirePassedFlow(xml);
    const observed = requireKitchenIosExecutionTarget(xml, stage.executionTarget?.udid);
    if (device && device !== observed.udid) throw new Error('Prior iOS import modes ran on different devices');
    device = observed.udid;
  }
  return device;
}

function proveRouteAlert({ device, platform, maestro, output, candidate, transport }) {
  const directory = join(output, 'route-alert');
  const run = runMaestroFlow({ device, platform, directory, maestro, transport, source: routeAlertNativeFlow(platform), label: `${platform}/route-alert` });
  const artifact = absolute => ({ path: relative(output, absolute), sha256: sha256(readFileSync(absolute)) });
  // This supplemental behavior check must never be indexed as a five-contract
  // package receipt or increment its executed flow counts.
  const summary = { status: 'passed', suite: 'route-alert', platform, candidate,
    ...(run.executionTarget ? { executionTarget: run.executionTarget } : { device }), executedFlows: run.verdict.executed,
    artifacts: [artifact(run.flow), artifact(run.junit), artifact(run.log), artifact(join(output, 'maestro-version.json')),
      ...(run.transportRecovery ? [artifact(run.transportRecovery)] : [])],
    screenshots: ROUTE_ALERT_SCREENSHOTS.map(name => artifact(screenshot(directory, name))),
    limits: ['Hosted simulator or emulator only. Native screen-reader speech and physical hardware are not tested.'] };
  writeFileSync(join(output, 'route-alert-results.json'), JSON.stringify(summary, null, 2) + '\n');
  console.log(`Kitchen ${platform} route-alert: one executed passing supplemental Maestro flow.`);
  return summary;
}

function proveSheetDialog({ device, platform, maestro, output, candidate, transport }) {
  const suite = 'sheet-dialog', directory = join(output, suite);
  const run = runMaestroFlow({ device, platform, directory, maestro, transport, source: sheetDialogNativeFlow(platform), label: `${platform}/${suite}` });
  const artifact = absolute => ({ path: relative(output, absolute), sha256: sha256(readFileSync(absolute)) });
  const summary = { status: 'passed', suite, platform, candidate,
    ...(run.executionTarget ? { executionTarget: run.executionTarget } : { device }), executedFlows: run.verdict.executed,
    artifacts: [artifact(run.flow), artifact(run.junit), artifact(run.log), artifact(join(output, 'maestro-version.json')),
      ...(run.transportRecovery ? [artifact(run.transportRecovery)] : [])],
    handlePositions: verifySheetPositions(
      sheetFrames.map(name => decodePng(readFileSync(screenshot(directory, name)))), platform),
    screenshots: sheetScreenshots(platform).map(name => artifact(screenshot(directory, name))),
    limits: ['Hosted simulator or emulator only. Native screen-reader speech and physical hardware are not tested.'] };
  writeFileSync(join(output, 'sheet-dialog-results.json'), JSON.stringify(summary, null, 2) + '\n');
  console.log(`Kitchen ${platform} ${suite}: one executed passing supplemental Maestro flow.`);
  return summary;
}

/** Creates the disposable CI iOS target or uses an already installed release app.
 * Local device installation/launch and interactive QA use Argent. */
export function proveNative({ consumer, platform, device, app, after, maestro, output, suite, androidAdb }) {
  const routeAlert = suite === 'route-alert', sheetDialog = suite === 'sheet-dialog';
  const supplemental = routeAlert || sheetDialog;
  if (suite !== undefined && !supplemental) throw new Error('Unknown supplemental native suite');
  if (after && (!supplemental || platform !== 'ios' || app || device ||
      process.platform !== 'darwin' || process.env.GITHUB_ACTIONS !== 'true' || !process.env.RUNNER_TEMP)) {
    throw new Error('Prior proof reuse requires the hosted iOS ' + (suite ?? 'supplemental') + ' suite');
  }
  if (supplemental && platform === 'ios' && !app && !after) throw new Error(`The iOS ${suite} suite needs a hosted app or verified prior proof`);
  if (!['ios', 'android'].includes(platform) || !maestro || (app ? platform !== 'ios' || device : (!device && !after))) {
    throw new Error('Native proof needs a platform, a Maestro executable and either an explicit device or a hosted iOS build');
  }
  const transport = androidAdb ? kitchenAndroidTransport({ adb: androidAdb, platform, device }) : undefined;
  consumer = resolve(consumer); output = resolve(output);
  const candidate = verifyInstalledConsumer(consumer), stages = [];
  if (after) {
    const proof = realpathSync(resolve(after));
    if (!proof.startsWith(realpathSync(process.env.RUNNER_TEMP) + sep)) throw new Error('Prior iOS proof must come from this hosted runner');
    device = priorKitchenIosDevice(proof, candidate);
  }
  // Never reuse a completed or failed run's files. Each invocation owns a new
  // output directory, and each flow can supply artifacts only from its stage.
  mkdirSync(dirname(output), { recursive: true });
  mkdirSync(output);
  // Check the actual pinned CLI immediately before the expensive iOS boot;
  // neither the early build preflight nor a cached record can satisfy this gate.
  verifyMaestroVersion({ maestro, output });
  if (app) device = prepareKitchenIos({ app }).udid;
  if (routeAlert) return proveRouteAlert({ device, platform, maestro, output, candidate, transport });
  if (sheetDialog) return proveSheetDialog({ device, platform, maestro, output, candidate, transport });
  for (const mode of MODES) {
    const directory = join(output, mode);
    const run = runMaestroFlow({ device, platform, directory, maestro, transport, source: nativeFlow(mode, { platform, hostedAndroid: Boolean(transport) }), label: `${platform}/${mode}` });
    const { executionTarget } = run;
    const image = screenshot(directory, `kitchen-${mode}-retained-shell`);
    stages.push({ importMode: mode, ...run.verdict, ...(executionTarget ? { executionTarget } : {}),
      ...(run.transportRecovery ? { transportRecovery: relative(output, run.transportRecovery) } : {}),
      flow: relative(output, run.flow), report: relative(output, run.junit), screenshot: relative(output, image) });
  }
  const artifact = path => ({ path, sha256: sha256(readFileSync(join(output, path))) });
  const components = COMPONENT_CONTRACTS.map(contract => ({ symbol: contract.symbol, status: 'passed', imports: stages.map(stage => ({ path: importFor(contract, stage.importMode), symbol: contract.symbol, rendered: true, assertedStates: contract.states })) }));
  // Counts describe executed JUnit flow cases, not an invented number of UI assertions.
  const assertions = { passed: stages.reduce((sum, stage) => sum + stage.executed, 0), failed: 0, skipped: 0 };
  const summary = { status: 'passed', platform, evidenceKinds: [platform], assertions, components, stages };
  const summaryPath = `${platform}-results.json`; writeFileSync(join(output, summaryPath), JSON.stringify(summary, null, 2) + '\n');
  const log = `${platform}.log`; writeFileSync(join(output, log), stages.map(stage => `PASS ${platform}/${stage.importMode}: ${stage.executed} executed JUnit flow`).join('\n') + '\n');
  const testSource = 'tooling/kitchen-sink/native-flow.mjs';
  const receipt = { schemaVersion: 1, kind: 'nyc-tron-library-render-evidence', platform, status: 'passed', candidate,
    manifestSha256: sourceFingerprint(readFileSync(join(root, 'docs/library/components.json'))), assertions, components,
    runner: { name: 'maestro', version: MAESTRO.version, command: 'node tooling/kitchen-sink/native-proof.mjs --consumer <installed-consumer> --platform ' + platform + (app ? ' --app <runner-simulator-build>' : ' --device <ephemeral-device>') + (transport ? ' --android-adb <hosted-sdk-adb>' : '') + ' --maestro <pinned-maestro> --output <evidence-directory>',
      testSource, testSha256: sha256(readFileSync(join(root, testSource))), exitCode: 0, log: artifact(log), screenshots: stages.map(stage => artifact(stage.screenshot)) },
    artifacts: [artifact(summaryPath), artifact('maestro-version.json'), ...stages.flatMap(stage => [artifact(stage.report), artifact(stage.flow), artifact(`${stage.importMode}/maestro.log`),
      ...(stage.transportRecovery ? [artifact(stage.transportRecovery)] : [])])],
    limits: ['JUnit counts are full executed flow cases; manual screen-reader speech and pixel contrast are separate reviews.', 'Dirty source is not release-candidate evidence.'] };
  writeFileSync(join(output, platform + '.json'), JSON.stringify(receipt, null, 2) + '\n');
  console.log(`Kitchen ${platform}: ${assertions.passed} actual passing JUnit flows, both import modes, five component contracts.`);
  return receipt;
}
if (isMainModule(import.meta.url)) {
  const args = process.argv.slice(2), options = {};
  for (let index = 0; index < args.length; index += 2) {
    const key = args[index]?.replace(/^--/, '');
    const option = key === 'android-adb' ? 'androidAdb' : key;
    if (!['consumer', 'platform', 'device', 'app', 'after', 'maestro', 'output', 'suite', 'android-adb'].includes(key) || !args[index + 1] || options[option]) throw new Error('Usage: --consumer <dir> --platform ios|android (--device <id> | --app <hosted-ios-build> | --after <ios-proof>) --maestro <executable> --output <dir> [--suite route-alert|sheet-dialog] [--android-adb <hosted-sdk-adb>]');
    options[option] = args[index + 1];
  }
  proveNative(options);
}
