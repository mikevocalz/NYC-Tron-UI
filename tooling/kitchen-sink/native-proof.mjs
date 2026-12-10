import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMainModule, sourceFingerprint } from '../library-components.mjs';
import { MAESTRO, requirePassedFlow } from '../native/ui-evidence.mjs';
import { requireKitchenIosExecutionTarget } from './ios-execution-target.mjs';
import { COMPONENT_CONTRACTS, MODES, importFor } from './contracts.mjs';
import { nativeFlow } from './native-flow.mjs';
import { ROUTE_ALERT_SCREENSHOTS, routeAlertNativeFlow } from './native-flow-route-alert.mjs';
import { SHEET_DIALOG_SCREENSHOTS, sheetDialogNativeFlow } from './native-flow-sheet-dialog.mjs';
import { prepareKitchenIos } from './prepare-ios.mjs';
import { sha256, verifyInstalledConsumer } from './prepare-consumer.mjs';
import { KITCHEN_FLOW_TIMEOUT_MS, maestroEnvironment, verifyMaestroVersion } from './maestro-version.mjs';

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
function runMaestroFlow({ device, platform, directory, maestro, source, label }) {
  mkdirSync(directory);
  const flow = join(directory, 'flow.yaml'), junit = join(directory, 'report.xml');
  writeFileSync(flow, source);
  const command = maestroFlowArguments({ device, platform, junit, directory, flow });
  const result = spawnSync(maestro, command, { cwd: directory, encoding: 'utf8', timeout: KITCHEN_FLOW_TIMEOUT_MS, maxBuffer: 32 * 1024 * 1024, env: maestroEnvironment() });
  const log = join(directory, 'maestro.log');
  const maestroLog = (result.stdout ?? '') + (result.stderr ?? '') + `\nExit code: ${result.status}\n`;
  writeFileSync(log, maestroLog);
  if (result.error || result.status !== 0) {
    process.stderr.write(`--- ${label} maestro.log (last 80 lines) ---\n` + maestroLog.split('\n').slice(-80).join('\n') + '\n');
    printFlowFailure({ label, junit, debug: join(directory, 'debug') });
    throw new Error(`${label} flow failed: ${result.error?.message ?? result.status}`);
  }
  const junitText = readFileSync(junit, 'utf8');
  const verdict = requirePassedFlow(junitText);
  const executionTarget = platform === 'ios' ? requireKitchenIosExecutionTarget(junitText, device) : undefined;
  return { flow, junit, log, verdict, executionTarget };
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

function proveRouteAlert({ device, platform, maestro, output, candidate }) {
  const directory = join(output, 'route-alert');
  const run = runMaestroFlow({ device, platform, directory, maestro, source: routeAlertNativeFlow(platform), label: `${platform}/route-alert` });
  const artifact = absolute => ({ path: relative(output, absolute), sha256: sha256(readFileSync(absolute)) });
  // This supplemental behavior check must never be indexed as a five-contract
  // package receipt or increment its executed flow counts.
  const summary = { status: 'passed', suite: 'route-alert', platform, candidate,
    ...(run.executionTarget ? { executionTarget: run.executionTarget } : { device }), executedFlows: run.verdict.executed,
    artifacts: [artifact(run.flow), artifact(run.junit), artifact(run.log), artifact(join(output, 'maestro-version.json'))],
    screenshots: ROUTE_ALERT_SCREENSHOTS.map(name => artifact(screenshot(directory, name))),
    limits: ['Hosted simulator or emulator only. Native screen-reader speech and physical hardware are not tested.'] };
  writeFileSync(join(output, 'route-alert-results.json'), JSON.stringify(summary, null, 2) + '\n');
  console.log(`Kitchen ${platform} route-alert: one executed passing supplemental Maestro flow.`);
  return summary;
}

function proveSheetDialog({ device, platform, maestro, output, candidate }) {
  const suite = 'sheet-dialog', directory = join(output, suite);
  const run = runMaestroFlow({ device, platform, directory, maestro, source: sheetDialogNativeFlow(platform), label: `${platform}/${suite}` });
  const artifact = absolute => ({ path: relative(output, absolute), sha256: sha256(readFileSync(absolute)) });
  const summary = { status: 'passed', suite, platform, candidate,
    ...(run.executionTarget ? { executionTarget: run.executionTarget } : { device }), executedFlows: run.verdict.executed,
    artifacts: [artifact(run.flow), artifact(run.junit), artifact(run.log), artifact(join(output, 'maestro-version.json'))],
    screenshots: SHEET_DIALOG_SCREENSHOTS.map(name => artifact(screenshot(directory, name))),
    limits: ['Hosted simulator or emulator only. Native screen-reader speech and physical hardware are not tested.'] };
  writeFileSync(join(output, 'sheet-dialog-results.json'), JSON.stringify(summary, null, 2) + '\n');
  console.log(`Kitchen ${platform} ${suite}: one executed passing supplemental Maestro flow.`);
  return summary;
}

/** Creates the disposable CI iOS target or uses an already installed release app.
 * Local device installation/launch and interactive QA use Argent. */
export function proveNative({ consumer, platform, device, app, after, maestro, output, suite }) {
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
  if (routeAlert) return proveRouteAlert({ device, platform, maestro, output, candidate });
  if (sheetDialog) return proveSheetDialog({ device, platform, maestro, output, candidate });
  for (const mode of MODES) {
    const directory = join(output, mode);
    const run = runMaestroFlow({ device, platform, directory, maestro, source: nativeFlow(mode), label: `${platform}/${mode}` });
    const { executionTarget } = run;
    const image = screenshot(directory, `kitchen-${mode}-retained-shell`);
    stages.push({ importMode: mode, ...run.verdict, ...(executionTarget ? { executionTarget } : {}),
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
    runner: { name: 'maestro', version: MAESTRO.version, command: 'node tooling/kitchen-sink/native-proof.mjs --consumer <installed-consumer> --platform ' + platform + (app ? ' --app <runner-simulator-build>' : ' --device <ephemeral-device>') + ' --maestro <pinned-maestro> --output <evidence-directory>',
      testSource, testSha256: sha256(readFileSync(join(root, testSource))), exitCode: 0, log: artifact(log), screenshots: stages.map(stage => artifact(stage.screenshot)) },
    artifacts: [artifact(summaryPath), artifact('maestro-version.json'), ...stages.flatMap(stage => [artifact(stage.report), artifact(stage.flow), artifact(`${stage.importMode}/maestro.log`)])],
    limits: ['JUnit counts are full executed flow cases; manual screen-reader speech and pixel contrast are separate reviews.', 'Dirty source is not release-candidate evidence.'] };
  writeFileSync(join(output, platform + '.json'), JSON.stringify(receipt, null, 2) + '\n');
  console.log(`Kitchen ${platform}: ${assertions.passed} actual passing JUnit flows, both import modes, five component contracts.`);
  return receipt;
}
if (isMainModule(import.meta.url)) {
  const args = process.argv.slice(2), options = {};
  for (let index = 0; index < args.length; index += 2) {
    const key = args[index]?.replace(/^--/, '');
    if (!['consumer', 'platform', 'device', 'app', 'after', 'maestro', 'output', 'suite'].includes(key) || !args[index + 1] || options[key]) throw new Error('Usage: --consumer <dir> --platform ios|android (--device <id> | --app <hosted-ios-build> | --after <ios-proof>) --maestro <executable> --output <dir> [--suite route-alert|sheet-dialog]');
    options[key] = args[index + 1];
  }
  proveNative(options);
}
