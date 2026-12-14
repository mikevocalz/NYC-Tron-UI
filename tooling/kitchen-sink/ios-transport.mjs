import { APP_ID } from './contracts.mjs';
import { KITCHEN_IOS_DEVICE, KITCHEN_IOS_VERSION } from './prepare-ios.mjs';

// A dead XCTest process can refuse Maestro's very first terminateApp call.
// Never retry a failed assertion, timeout, or a session that reached the app.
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
