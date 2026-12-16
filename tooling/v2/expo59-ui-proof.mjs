import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { resumeKitchenScene, waitForPixelLauncher } from '../kitchen-sink/native-launch.mjs';
import { APP_ID, MODES } from '../kitchen-sink/contracts.mjs';
import { requireKitchenIosExecutionTarget } from '../kitchen-sink/ios-execution-target.mjs';
import { KITCHEN_FLOW_TIMEOUT_MS, maestroEnvironment } from '../kitchen-sink/maestro-version.mjs';
import { maestroFlowArguments, printFlowFailure } from '../kitchen-sink/native-proof.mjs';
import { sha256, verifyInstalledConsumer } from '../kitchen-sink/prepare-consumer.mjs';
import { isMainModule } from '../library-components.mjs';
import { requirePassedFlow } from '../native/ui-evidence.mjs';
import { verifyPinnedGraph } from './expo59-consumer.mjs';

const directLeaves = Object.freeze([
  'forms/Switch', 'forms/Checkbox', 'forms/Radio', 'forms/OptionPicker', 'forms/Textarea',
  'feedback/Spinner', 'feedback/ProgressBar', 'feedback/CircularProgress', 'feedback/Toast',
  'overlays/Dialog', 'overlays/AlertDialog', 'overlays/Sheet', 'overlays/Lightbox',
].map(path => '@nyc-tron/ui/components/' + path));
const readJSON = file => JSON.parse(readFileSync(file, 'utf8'));
const writeJSON = (file, data) => writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
const input = 'Expo59 archive';
const nativeCoverage = {
  Spinner: 'Expo UI native indicator accessibility label, not the animation',
  ProgressBar: 'Expo UI native indicator label on iOS and updated content description on Android',
  CircularProgress: 'RN wrapper and updated app-owned value only; the nested native indicator is hidden from accessibility',
  Lightbox: 'gallery position changes and the gallery closes; image pixels and decode are not asserted on native',
};

export function expo59NativeFlow(mode) {
  if (!MODES.includes(mode)) throw new Error('Unknown kitchen import mode');
  const flow = [`appId: ${APP_ID}`, `name: Expo 59 UI leaves with ${mode} base import`, '---',
    '- launchApp:', '    clearState: true', ...waitForPixelLauncher, ...resumeKitchenScene,
    '- extendedWaitUntil:', '    visible:', '      id: ui59-enter', '    timeout: 90000'];
  const tap = (key, value) => flow.push('- tapOn:', `    ${key}: ${JSON.stringify(value)}`);
  const see = (key, value) => flow.push('- assertVisible:', `    ${key}: ${JSON.stringify(value)}`);
  const missing = (key, value) => flow.push('- assertNotVisible:', `    ${key}: ${JSON.stringify(value)}`);
  const reach = (key, value) => flow.push('- scrollUntilVisible:', '    element:', `      ${key}: ${JSON.stringify(value)}`,
    '    direction: DOWN', '    visibilityPercentage: 100', '    timeout: 30000');
  tap('id', 'ui59-enter');
  tap('id', 'ui59-mode-' + mode);
  see('text', 'Expo UI probe: ' + mode + ' base imports; direct Expo UI leaves');
  tap('id', 'ui59-switch');
  see('text', '^Sync on$');
  tap('id', 'ui59-checkbox');
  see('text', '^Receipts on$');
  reach('id', 'ui59-radio-month');
  tap('id', 'ui59-radio-month');
  reach('text', '^Period monthly$');
  see('text', '^Period monthly$');
  reach('text', '^JSON format$');
  tap('text', '^JSON format$');
  reach('text', '^Format JSON$');
  see('text', '^Format JSON$');
  reach('id', 'ui59-note');
  tap('id', 'ui59-note');
  flow.push('- inputText: ' + JSON.stringify(input));
  // Compose leaves the covered button in the accessibility tree. A tap on
  // its reported center can otherwise press the Android space bar.
  flow.push('- runFlow:', '    when:', '      platform: Android', '    commands:', '      - hideKeyboard');
  see('id', 'ui59-finish-note');
  tap('id', 'ui59-finish-note');
  reach('id', 'ui59-note-result');
  see('text', '^Note: ' + input + '$');
  flow.push(`- takeScreenshot: expo59-${mode}-choices`);
  tap('id', 'ui59-group-feedback');
  see('id', 'ui59-spinner');
  see('text', '^Preparing archive$');
  see('id', 'ui59-progress');
  see('id', 'ui59-circular');
  reach('id', 'ui59-advance');
  tap('id', 'ui59-advance');
  see('text', '^Progress 65$');
  flow.push('- scrollUntilVisible:', '    element:', '      id: ui59-progress',
    '    direction: UP', '    visibilityPercentage: 100', '    timeout: 30000');
  // The Spinner and linear indicator carry these names on their actual
  // Expo UI views; the CircularProgress name lives on its RN wrapper.
  flow.push('- runFlow:', '    when:', '      platform: iOS', '    commands:',
    '      - assertVisible:', '          text: "^Linear archive progress$"',
    '- runFlow:', '    when:', '      platform: Android', '    commands:',
    '      - assertVisible:', '          text: "^Linear archive progress, Linear 65 percent$"');
  reach('id', 'ui59-toast');
  tap('id', 'ui59-toast');
  see('text', '^Archive saved$');
  tap('text', '^Inspect archive$');
  reach('text', '^Archive inspected$');
  see('text', '^Archive inspected$');
  flow.push(`- takeScreenshot: expo59-${mode}-feedback`);
  tap('id', 'ui59-group-overlays');
  tap('id', 'ui59-open-dialog');
  see('text', '^Archive details$');
  tap('id', 'ui59-dialog-action');
  missing('text', '^Archive details$');
  see('text', '^Details accepted$');
  tap('id', 'ui59-open-alert');
  see('text', '^Discard the temporary archive\\?$');
  tap('text', '^Keep archive$');
  missing('text', '^Discard the temporary archive\\?$');
  see('text', '^Archive kept$');
  tap('id', 'ui59-open-sheet');
  see('text', '^Archive tools content$');
  tap('id', 'ui59-sheet-close');
  missing('text', '^Archive tools content$');
  see('text', '^Sheet closed$');
  tap('id', 'ui59-open-lightbox');
  see('text', '^Image 1 of 2$');
  tap('text', '^Next archive image$');
  see('text', '^Image 2 of 2$');
  flow.push(`- takeScreenshot: expo59-${mode}-gallery`);
  tap('text', '^Close archive gallery$');
  missing('text', '^Image 2 of 2$');
  see('text', '^Gallery closed$');
  return flow.join('\n') + '\n';
}

function checkedConsumer(consumer) {
  const candidate = verifyInstalledConsumer(consumer);
  verifyPinnedGraph(readJSON(join(consumer, 'package-lock.json')));
  const fixture = readFileSync(join(consumer, 'Expo59UI.tsx'));
  const reviewed = readFileSync(new URL('./expo59-ui-fixture.tsx', import.meta.url));
  assert.deepEqual(fixture, reviewed, 'The installed consumer fixture must match the reviewed source');
  return { candidate, fixtureSha256: sha256(fixture), runnerSha256: sha256(readFileSync(new URL(import.meta.url))),
    version: '59.0.0', directLeaves, modes: MODES,
    scope: 'Direct Expo UI-backed leaves are mounted in both modes. The UI root does not export these leaves. No adapter packages are installed.' };
}

export async function proveWebUI({ consumer, tools, webDirectory, output }) {
  consumer = realpathSync(consumer);
  webDirectory = realpathSync(webDirectory);
  assert.ok(webDirectory.startsWith(consumer + sep), 'Use the installed archive consumer export');
  const evidence = checkedConsumer(consumer);
  const require = createRequire(join(resolve(tools), 'package.json'));
  const { chromium } = require('playwright');
  const server = createServer((request, response) => require('serve-handler')(request, response, { public: webDirectory }));
  await new Promise((yes, no) => { server.once('error', no); server.listen(0, '127.0.0.1', yes); });
  let browser;
  const stages = [];
  try {
    browser = await chromium.launch();
    for (const mode of MODES) {
      const page = await browser.newPage({ viewport: { width: 430, height: 960 } });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const id = value => page.getByTestId('ui59-' + value);
      const click = value => id(value).click();
      const sees = value => page.getByText(value, { exact: true }).waitFor();
      const rendered = [];
      await page.goto(`http://127.0.0.1:${server.address().port}`);
      await click('enter');
      await click('mode-' + mode);
      await sees('Expo UI probe: ' + mode + ' base imports; direct Expo UI leaves');
      await id('switch').press('Space');
      await sees('Sync on');
      assert.equal(await id('switch').isChecked(), true);
      await id('checkbox').press('Space');
      await sees('Receipts on');
      assert.equal(await id('checkbox').isChecked(), true);
      await click('radio-month');
      await sees('Period monthly');
      await page.getByRole('radio', { name: 'JSON format' }).click();
      await sees('Format JSON');
      await id('note').fill(input);
      await click('finish-note');
      await sees('Note: ' + input);
      rendered.push(...directLeaves.slice(0, 5));

      await click('group-feedback');
      await id('spinner').waitFor();
      await id('progress').waitFor();
      await id('circular').waitFor();
      await click('advance');
      await sees('Progress 65');
      const progress = page.getByRole('progressbar', { name: 'Linear archive progress' });
      assert.equal(await progress.getAttribute('aria-valuenow'), '65');
      assert.equal(await id('circular').getAttribute('aria-valuenow'), '65');
      await click('toast');
      await sees('Archive saved');
      await page.getByRole('button', { name: 'Inspect archive' }).click();
      await sees('Archive inspected');
      rendered.push(...directLeaves.slice(5, 9));

      await click('group-overlays');
      await click('open-dialog');
      const dialog = page.getByRole('dialog', { name: 'Archive details' });
      await dialog.waitFor();
      await click('dialog-action');
      await dialog.waitFor({ state: 'hidden' });
      await sees('Details accepted');
      await click('open-alert');
      const alert = page.getByRole('alertdialog', { name: 'Discard the temporary archive?' });
      await alert.getByRole('button', { name: 'Keep archive' }).click();
      await alert.waitFor({ state: 'hidden' });
      await sees('Archive kept');
      await click('open-sheet');
      await sees('Archive tools content');
      await page.getByRole('button', { name: 'Close archive tools' }).click();
      await sees('Sheet closed');
      await page.getByText('Archive tools content', { exact: true }).waitFor({ state: 'hidden' });
      await click('open-lightbox');
      const gallery = page.getByRole('dialog', { name: 'Archive images' });
      await sees('Image 1 of 2');
      await gallery.getByRole('button', { name: 'Next archive image' }).click();
      await sees('Image 2 of 2');
      const asset = gallery.getByRole('img', { name: 'Second archive logo' });
      assert.ok(await asset.evaluate(async node => {
        const image = node instanceof HTMLImageElement ? node : node.querySelector('img');
        if (!image) return false;
        await image.decode();
        return image.naturalWidth > 0 && image.naturalHeight > 0;
      }), 'The packed Lightbox renders a decoded local image');
      await gallery.getByRole('button', { name: 'Close archive gallery' }).click();
      await gallery.waitFor({ state: 'hidden' });
      await sees('Gallery closed');
      rendered.push(...directLeaves.slice(9));
      assert.deepEqual(rendered, directLeaves);
      assert.deepEqual(errors, []);
      stages.push({ importMode: mode, status: 'passed', rendered });
      await page.close();
    }
    mkdirSync(output, { recursive: true });
    writeJSON(join(output, 'web.json'), { ...evidence, kind: 'expo59-ui-supplement', status: 'passed', platform: 'web', browser: browser.version(), stages });
  } finally {
    if (browser) await browser.close();
    await new Promise(yes => server.close(yes));
  }
  console.log(`Expo 59 UI supplemental Chromium: ${directLeaves.length} direct leaves, ${stages.length} base import modes`);
}

export function proveNativeUI({ consumer, maestro, platform, prior, output, device }) {
  assert.ok(['ios', 'android'].includes(platform));
  const evidence = checkedConsumer(resolve(consumer));
  if (platform === 'ios') {
    assert.ok(!device, 'Use the exact already booted iOS target from the preceding kitchen receipt');
    const original = readJSON(prior);
    assert.equal(original.platform, 'ios');
    assert.equal(original.status, 'passed');
    assert.deepEqual(original.candidate, evidence.candidate);
    const summary = readJSON(join(dirname(resolve(prior)), 'ios-results.json'));
    assert.deepEqual(summary.stages.map(stage => stage.importMode), MODES);
    device = summary.stages[0].executionTarget.udid;
    assert.ok(summary.stages.every(stage => stage.executionTarget.udid === device), 'Baseline iOS stages must agree on the execution target');
  }
  assert.ok(device, 'A native execution target is required');
  output = resolve(output);
  mkdirSync(output);
  const stages = [];
  for (const mode of MODES) {
    const directory = join(output, mode);
    mkdirSync(directory);
    const flow = join(directory, 'flow.yaml'), junit = join(directory, 'report.xml'), log = join(directory, 'maestro.log');
    writeFileSync(flow, expo59NativeFlow(mode));
    const command = maestroFlowArguments({ device, platform, junit, directory, flow });
    const result = spawnSync(maestro, command, { cwd: directory, encoding: 'utf8', timeout: KITCHEN_FLOW_TIMEOUT_MS,
      maxBuffer: 32 * 1024 * 1024, env: maestroEnvironment() });
    writeFileSync(log, (result.stdout ?? '') + (result.stderr ?? '') + '\nExit code: ' + result.status + '\n');
    if (result.error || result.status !== 0) {
      printFlowFailure({ label: `expo59-ui/${platform}/${mode}`, junit, debug: join(directory, 'debug') });
      throw new Error(`Expo 59 UI supplemental flow failed: ${result.error?.message ?? result.status}`);
    }
    const xml = readFileSync(junit, 'utf8');
    const verdict = requirePassedFlow(xml);
    const executionTarget = platform === 'ios' ? requireKitchenIosExecutionTarget(xml, device) : undefined;
    stages.push({ importMode: mode, ...verdict, ...(executionTarget ? { executionTarget } : {}),
      artifacts: ['flow.yaml', 'report.xml', 'maestro.log'].map((name, index) => ({ path: mode + '/' + name, sha256: sha256(readFileSync([flow, junit, log][index])) })) });
  }
  writeJSON(join(output, platform + '.json'), { ...evidence, kind: 'expo59-ui-supplement', status: 'passed', platform, device, nativeCoverage, stages });
  console.log(`Expo 59 UI supplemental ${platform}: ${stages.length} executed JUnit cases over ${directLeaves.length} direct leaves`);
}

if (isMainModule(import.meta.url)) {
  const keys = ['consumer', 'tools', 'web-dir', 'output', 'maestro', 'platform', 'prior', 'device'];
  const { values } = parseArgs({ options: Object.fromEntries(keys.map(name => [name, { type: 'string' }])) });
  const { consumer, tools, output, maestro, platform, prior, device, 'web-dir': webDirectory } = values;
  if (!consumer || !output) throw new Error('--consumer and --output are required');
  if (platform === 'web' && tools && webDirectory) await proveWebUI({ consumer, tools, webDirectory, output });
  else if ((platform === 'ios' && prior || platform === 'android' && device) && maestro) proveNativeUI({ consumer, maestro, platform, prior, output, device });
  else throw new Error('Choose web with tools/web-dir or a native platform with Maestro and the existing execution target');
}
