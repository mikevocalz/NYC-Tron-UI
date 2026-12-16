import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { COMPONENT_CONTRACTS, MODES } from './contracts.mjs';
import { nativeFlow } from './native-flow.mjs';
import { ROUTE_ALERT_DRAFT, ROUTE_ALERT_SCREENSHOTS, routeAlertNativeFlow } from './native-flow-route-alert.mjs';
import { priorKitchenIosDevice, proveNative } from './native-proof.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const steps = routeAlertNativeFlow().split(/\n(?=- )/).slice(1).map(step => step.trimEnd());
const tapId = id => `- tapOn:\n    id: ${id}`;
const visibleId = id => `- assertVisible:\n    id: ${id}`;
const visibleText = (id, text) => visibleId(id) + '\n    text: ' + JSON.stringify(text);

test('the iOS flow types a real draft, sees exact native alert actions and verifies Cancel and Confirm', () => {
  const tapRequest = steps.flatMap((step, index) => step === tapId('kitchen-alert-request') ? [index] : []);
  assert.equal(tapRequest.length, 2);
  const [request, reopen] = tapRequest;
  const matchTitle = `- extendedWaitUntil:\n    visible:\n      text: ${JSON.stringify('^Discard the route plan\\?$')}\n    timeout: 15000`;
  const absentTitle = `- assertNotVisible:\n    text: ${JSON.stringify('^Discard the route plan\\?$')}`;
  const draftValue = visibleText('kitchen-alert-route-draft', `^${ROUTE_ALERT_DRAFT}$`);
  const past = steps.slice(0, request);
  assert.deepEqual(past.slice(-4), [
    `- inputText: ${JSON.stringify(ROUTE_ALERT_DRAFT)}`,
    tapId('^Return$'),
    '- assertNotVisible:\n    id: ^UIKeyboardLayoutStar Preview$',
    draftValue,
  ]);
  const alert = [matchTitle, '- assertVisible:\n    text: "^Keep editing$"', '- assertVisible:\n    text: "^Discard route plan$"'];
  assert.deepEqual(steps.slice(request + 1, reopen), [...alert,
    `- takeScreenshot: ${ROUTE_ALERT_SCREENSHOTS[0]}`,
    '- tapOn:\n    text: "^Keep editing$"',
    absentTitle, visibleId('kitchen-alert-route'),
    visibleText('kitchen-alert-result', '^Discard canceled\\. The route draft was kept\\.$'),
    draftValue,
    visibleId('kitchen-alert-request') + '\n    enabled: true',
  ]);
  assert.deepEqual(steps.slice(reopen + 1), [...alert,
    '- tapOn:\n    text: "^Discard route plan$"',
    absentTitle, visibleId('kitchen-alert-route'),
    visibleText('kitchen-alert-result', '^The route draft was discarded\\.$'),
    visibleId('kitchen-alert-route-draft'),
    draftValue.replace('- assertVisible:', '- assertNotVisible:'),
    visibleId('kitchen-alert-request') + '\n    enabled: false',
    `- takeScreenshot: ${ROUTE_ALERT_SCREENSHOTS[1]}`,
  ]);
  assert.doesNotMatch(routeAlertNativeFlow(), /optional:|point:|skip:|runScript:|evalScript:|kitchen-route-alert/);
});

test('supplemental flow selectors match the current installed kitchen fixture', () => {
  const fixture = read('../../examples/kitchen-sink/overlay-fixtures.tsx');
  for (const id of ['kitchen-alert-route-open', 'kitchen-alert-route', 'kitchen-alert-route-draft', 'kitchen-alert-request', 'kitchen-alert-result']) {
    assert.ok(fixture.includes(`testID="${id}"`), id);
  }
  assert.match(fixture, /<Modal visible=\{state\.routeOpen\} presentationStyle="fullScreen"/);
  assert.match(fixture, /<Portal host=\{confirmationHost\}>\s*<AlertDialog title="Discard the route plan\?"/);
  assert.match(fixture, /confirmLabel="Discard route plan" cancelLabel="Keep editing"/);
  assert.match(fixture, /<PortalHost name=\{confirmationHost\} fill=\{false\} testID="kitchen-alert-route-host"/);
});

test('supplemental iOS requires hosted ownership and leaves the five-contract flow counts separate', () => {
  assert.throws(() => proveNative({ suite: 'route-alert', platform: 'android', after: '/tmp/ios' }), /hosted iOS route-alert suite/);
  assert.throws(() => proveNative({ suite: 'route-alert', platform: 'ios', device: 'other-device' }), /hosted app or verified prior proof/);
  assert.equal(COMPONENT_CONTRACTS.length, 5);
  assert.equal(MODES.length, 2);
  for (const mode of MODES) {
    assert.equal((nativeFlow(mode).match(/^- assertVisible:/gm) ?? []).length, 27);
    assert.doesNotMatch(nativeFlow(mode), /route-alert|kitchen-alert/);
  }
  const proof = read('./native-proof.mjs');
  assert.match(proof, /verifyMaestroVersion\(\{ maestro, output \}\);\n  if \(app\) device = prepareKitchenIos\(\{ app \}\).udid;\n  if \(routeAlert\) return proveRouteAlert/);
  const supplemental = proof.slice(proof.indexOf('function proveRouteAlert'), proof.indexOf('export function proveNative'));
  assert.match(supplemental, /'route-alert-results\.json'/);
  assert.doesNotMatch(supplemental, /'ios\.json'|COMPONENT_CONTRACTS/);
});


test('Android uses the emulator keyboard command without changing the route assertions', () => {
  const flow = routeAlertNativeFlow('android');
  assert.match(flow, /^name: Kitchen sink android route confirmation$/m);
  assert.match(flow, /- inputText: .*\n- hideKeyboard\n- assertVisible:/);
  assert.doesNotMatch(flow, /Preview\$|id: \^Return/);
  assert.equal((flow.match(/^- assertVisible:/gm) ?? []).length, (routeAlertNativeFlow().match(/^- assertVisible:/gm) ?? []).length);
});

test('hosted CI runs the overlay flow after both proofs, reusing their simulator and emulator', () => {
  const workflow = read('../../.github/workflows/kitchen-sink.yml');
  const commands = workflow.split('\n').filter(line => line.includes('node tooling/kitchen-sink/native-proof.mjs'));
  assert.equal(commands.length, 6);
  assert.match(commands[0], /--platform android --device emulator-5554 .*--output "\$RUNNER_TEMP\/proof"$/);
  assert.match(commands[1], /--platform android --device emulator-5554 .*--suite route-alert --output "\$RUNNER_TEMP\/proof\/overlay"$/);
  assert.match(commands[3], /--platform ios --app "\$app" .*--output "\$RUNNER_TEMP\/proof"$/);
  assert.match(commands[4], /--platform ios --after "\$RUNNER_TEMP\/proof" .*--suite route-alert --output "\$RUNNER_TEMP\/proof\/overlay"$/);
  assert.doesNotMatch(commands[4], /--app|--device/);
});

test('the iOS supplemental run can only reuse both checksum-bound reports from the same tested install and target', t => {
  const path = mkdtempSync(join(tmpdir(), 'tron-kitchen-prior-ios-'));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  const candidate = { sourceCommit: 'a'.repeat(40) };
  const udid = 'C898E3E4-5033-4085-B886-963EE2D0C478';
  const retainedXml = read('./fixtures/ios-ef8-direct-report.xml');
  const reportFor = id => retainedXml.replace(udid, id);
  const write = (name, contents) => {
    writeFileSync(join(path, name), contents);
    return { path: name, sha256: createHash('sha256').update(contents).digest('hex') };
  };
  for (const mode of MODES) mkdirSync(join(path, mode));
  const save = (secondDevice = udid) => {
    const artifacts = MODES.map((mode, i) => write(mode + '/report.xml', reportFor(i ? secondDevice : udid)));
    const stages = MODES.map((mode, i) => ({
      importMode: mode, report: mode + '/report.xml', executionTarget: { udid: i ? secondDevice : udid },
    }));
    artifacts.push(write('ios-results.json', JSON.stringify({ platform: 'ios', status: 'passed', stages })));
    write('ios.json', JSON.stringify({ platform: 'ios', status: 'passed', kind: 'nyc-tron-library-render-evidence', candidate, artifacts }));
  };
  save();
  assert.equal(priorKitchenIosDevice(path, candidate), udid);
  assert.throws(() => priorKitchenIosDevice(path, { sourceCommit: 'b'.repeat(40) }), /exact installed candidate/);
  write('root/report.xml', retainedXml + '\n');
  assert.throws(() => priorKitchenIosDevice(path, candidate), /artifact differs/);
  save('A898E3E4-5033-4085-B886-963EE2D0C478');
  assert.throws(() => priorKitchenIosDevice(path, candidate), /different devices/);
});

test('the alert shortcut must expose an enabled route trigger before tapping it', () => {
  const app = read('../../examples/kitchen-sink/App.tsx');
  assert.match(app, /testID="jump-alerts"\s+onPress=\{.*scrollToEnd/);
  for (const platform of ['android', 'ios']) {
    const flow = routeAlertNativeFlow(platform);
    assert.ok(flow.includes([tapId('jump-alerts'), visibleId('kitchen-alert-route-open'),
      '    enabled: true', tapId('kitchen-alert-route-open')].join('\n')));
  }
});
