import { MAESTRO } from '../native/ui-evidence.mjs';
import { APP_ID } from './contracts.mjs';
import { KITCHEN_IOS_DEVICE, KITCHEN_IOS_VERSION } from './prepare-ios.mjs';

// A dead XCTest process can refuse Maestro's very first terminateApp call.
// This disconnect rule excludes timeouts and any session that reached the app.
export function isInitialXCTestDisconnect({ device, result, junit, debug }) {
  if (result.error || result.status !== 1 || !/^[a-f0-9-]{36}$/i.test(device)) return false;
  if (!junit.includes(`device="${KITCHEN_IOS_DEVICE} - iOS ${KITCHEN_IOS_VERSION} - ${device}"`) ||
      (junit.match(/<testcase\b/g) ?? []).length !== 1 ||
      !/<testcase\b[^>]*status="ERROR"[^>]*>\s*<failure>Unknown error<\/failure>\s*<\/testcase>/.test(junit)) return false;
  const selected = /TestCommand\.runShardSuite: \[shard 1\] Selected device ([\w-]+) using port (\d+) /.exec(debug);
  if (selected?.[1] !== device) return false;
  const launch = `Launch app "${APP_ID}" with clear state`;
  const commands = [...debug.matchAll(/CliConsoleListener\.onCommandStart: ([^\r\n]*)/g)];
  const expected = ['Define variables RUNNING', 'Apply configuration RUNNING', launch + ' RUNNING'];
  if (commands.length !== expected.length || commands.some((m,i) => m[1] !== expected[i])) return false;
  const tail = debug.slice(commands.at(-1).index);
  return tail.includes('XCTestDriverClient.transportCall: Transport unreachable while processing terminateApp') &&
    tail.includes('Failed to connect to /127.0.0.1:' + selected[2] + '\n') &&
    tail.includes('java.net.ConnectException: Connection refused') &&
    tail.includes('CommandFailed: Device became unreachable while processing terminateApp') &&
    tail.includes('onCommandFinished: ' + launch + ' FAILED') &&
    !tail.includes('onCommandFinished: ' + launch + ' COMPLETED');
}

// Maestro creates no JUnit or command timeline if its own runner crashes
// before a session opens. A startup timeout alone cannot identify that crash.
export function isXCTestBootstrapCrash({ device, flow, result, maestroLog, debug, runner }) {
  if (!result || result.error || result.signal || result.status !== 1 || !/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(device)) return false;
  if (![maestroLog, debug, runner].every(value => typeof value === 'string' && value.length > 0)) return false;
  const timeout = 'iOS driver not ready in time, consider increasing timeout by configuring MAESTRO_DRIVER_STARTUP_TIMEOUT env variable';
  const prefix = timeout + '\n\nThe stack trace was:\nxcuitest.installer.LocalXCTestInstaller$IOSDriverTimeoutException: ' + timeout;
  const stack = maestroLog.trim();
  if (!stack.startsWith(prefix + '\n') || !stack.includes('at maestro.cli.session.MaestroSessionManager.createIOS(') ||
      !/^(?:\n\tat [^\n]+)+\s*Exit code: 1$/.test(stack.slice(prefix.length))) return false;

  if (!debug.includes('Maestro Version: ' + MAESTRO.version + '\n') ||
      /CliConsoleListener\.onCommand|XCTestDriverClient\.transportCall|CommandFailed|Assertion is false|launchApp/.test(debug)) return false;
  const selections = [...debug.matchAll(/TestCommand\.runShardSuite: \[shard (\d+)\] Selected device (\S+) using port (\d+) with execution plan ExecutionPlan\(flowsToRun=\[([^\]]+)\]/g)];
  if (selections.length !== 1 || selections[0][1] !== '1' || selections[0][2] !== device || selections[0][4] !== flow) return false;
  const port = selections[0][3];
  if (!Number(port) || Number(port) > 65535) return false;
  const builds = [...debug.matchAll(/\[xcodebuild, test-without-building, [^\n]*?-destination, id=([^,]+), -derivedDataPath, ([^\]]+)\] with \{TEST_RUNNER_PORT=(\d+)\}/g)];
  if (builds.length !== 1 || builds[0][1] !== device || builds[0][3] !== port ||
      !runner.includes(builds[0][2] + '/Logs/Test/Test-maestro-driver-ios-') ||
      !runner.includes('versionAndBuild = ' + KITCHEN_IOS_VERSION + ' (')) return false;
  const check = 'Perform XCUITest driver status check on ' + device;
  const expected = ['[Start] ' + check, '[Failed] ' + check + ', exception: java.net.ConnectException: Failed to connect to /127.0.0.1:' + port];
  const checks = [...debug.matchAll(/LocalXCTestInstaller\.xcTestDriverStatusCheck: ([^\n]*)/g)];
  if (!checks.length || checks.length % 2 || checks.some((match, index) => match[1] !== expected[index % 2]) ||
      checks.at(-1).index < builds[0].index || !debug.trimEnd().endsWith(checks.at(-1)[0])) return false;
  // The process named here is the automation runner, never the app under test.
  const pid = /maestro-driver-iosUITests-Runner \((\d+)\) encountered/.exec(runner)?.[1];
  if (!pid) return false;
  const crash = 'Testing failed:\n\tmaestro-driver-iosUITests-Runner (' + pid + ') encountered an error ' +
    '(Early unexpected exit, operation never finished bootstrapping - no restart will be attempted. ' +
    '(Underlying Error: The test runner crashed while preparing to run tests: ' +
    'maestro-driver-iosUITests-Runner at -[XCTWaiter(StallHandling) handleStalledWait:]))\n\n** TEST EXECUTE FAILED **';
  return !/Test (?:Case|Suite) |Running tests|\[FlyingFox\]/.test(runner) &&
    runner.trimEnd().endsWith(crash);
}
