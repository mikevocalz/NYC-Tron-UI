import assert from 'node:assert/strict';
import { openAsBlob } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { COMPONENT_CONTRACTS, MODES, importFor } from '../kitchen-sink/contracts.mjs';

const devices = new Map([
  ['ios', 'iPhone 16'],
  ['ipados', 'iPad.*'],
  ['android', 'Google Pixel 9'],
  ['android-tablet', 'Samsung Galaxy Tab S.*'],
  ['foldable', 'Samsung Galaxy .*Fold *7'],
]);

export async function exercise({ tap, visible, expectText, disabled, type, resize }, mode, target) {
  await expectText('alias-result', '10 public imports resolve to 5 component identities.');
  await tap('imports-' + mode);
  await expectText('imports-result', 'Rendering: ' + mode + ' imports');
  await tap('button-primary');
  await disabled('button-disabled');
  await disabled('button-loading');
  await expectText('button-result', 'Press count: 1');
  if (target === 'foldable') {
    await resize(2);
    await expectText('button-result', 'Press count: 1', true);
    await resize(1);
    await expectText('button-result', 'Press count: 1', true);
  }
  for (const style of ['raised', 'sunken', 'transparent']) await visible('card-' + style);
  await type('field-editable', 'Tron');
  await disabled('field-disabled');
  await expectText('draft-result', 'Draft: Tron');
  await tap('Editor', true);
  await expectText('rail-result', 'Selected: editor');
  await tap('shell-edge');
  await tap('shell-rtl');
  await expectText('shell-draft', 'Tron');
  await expectText('shell-result', 'Physical edge: left; text: RTL');
}

export async function verify(target, revision, runUrl, session) {
  assert(devices.has(target), 'Unknown device class');
  assert.match(revision, /^[a-f0-9]{40}$/);
  const results = [];
  for (const mode of MODES) {
    const device = await session(devices.get(target), mode, driver => exercise(driver, mode, target));
    for (const contract of COMPONENT_CONTRACTS) {
      results.push({
        id: importFor(contract, mode) + '#' + contract.symbol,
        target, check: contract.symbol === 'Card' ? 'render' : 'interaction', device, runUrl,
      });
    }
  }
  return { revision, results };
}

function appium(call, ios) {
  const get = path => call(path);
  const execute = (action, args) => call('/execute/sync', {
    script: 'browserstack_executor: ' + JSON.stringify({ action, arguments: args }), args: [],
  });
  async function swipe(reverse) {
    const { width, height } = await get('/window/rect');
    const move = (fraction, duration) => ({
      type: 'pointerMove', duration, x: Math.floor(width / 2), y: Math.floor(height * fraction),
    });
    await call('/actions', { actions: [{
      type: 'pointer', id: 'finger', parameters: { pointerType: 'touch' },
      actions: [move(reverse ? 0.35 : 0.7, 0), { type: 'pointerDown', button: 0 },
        move(reverse ? 0.7 : 0.35, 600), { type: 'pause', duration: 150 }, { type: 'pointerUp', button: 0 }],
    }] });
  }
  async function visible(id, label = false, retryAbove = false) {
    const selector = ios || label
      ? { using: 'accessibility id', value: id }
      : { using: 'xpath', value: '//*[@resource-id="' + id + '"]' };
    for (let attempt = 0; attempt < 16; attempt++) {
      const elements = await call('/elements', selector);
      for (const item of elements) {
        const element = '/element/' + item['element-6066-11e4-a52e-4f735466cecf'];
        if (await get(element + '/displayed')) return element;
      }
      if (attempt > 1) await swipe(retryAbove && attempt < 6);
      await wait(350);
    }
    throw new Error('Missing visible kitchen fixture ' + id);
  }
  const tap = async (id, label) => call(await visible(id, label) + '/click', {});
  return {
    visible, tap, execute,
    disabled: async id => assert.equal(await get(await visible(id) + '/enabled'), false, id),
    expectText: async (id, expected, retryAbove) => {
      const element = await visible(id, false, retryAbove);
      for (let retry = 0; retry < 5; retry++) {
        if (await get(element + '/text') === expected) return;
        await wait(300);
      }
      throw new Error('Unexpected content for ' + id + ', expected ' + expected);
    },
    type: async (id, text) => {
      const element = await visible(id);
      await call(element + '/click', {});
      await call(element + '/value', { text });
      if (ios) await tap('Return');
      else await call('/appium/device/hide_keyboard', {});
    },
    resize: async state => {
      const before = await get('/window/rect');
      await execute('adbShell', { command: 'cmd device_state state ' + state });
      for (let n = 0; n < 10; n++) {
        await wait(750);
        const after = await get('/window/rect');
        if (state === 2 ? after.width > before.width : after.width < before.width) return;
      }
      throw new Error('No expected fold posture change');
    },
  };
}

async function main(env) {
  const { TARGET: target, GITHUB_SHA: revision, BROWSERSTACK_USERNAME: user, BROWSERSTACK_ACCESS_KEY: key } = env;
  assert(user && key && devices.has(target), 'Select a device and supply BrowserStack credentials');
  const ios = target === 'ios' || target === 'ipados';
  const runUrl = 'https://github.com/' + env.GITHUB_REPOSITORY + '/actions/runs/' + env.GITHUB_RUN_ID;
  const headers = { Authorization: 'Basic ' + Buffer.from(user + ':' + key).toString('base64') };
  const form = new FormData();
  const file = ios ? 'lab.ipa' : 'lab.apk';
  form.append('file', await openAsBlob(env.RUNNER_TEMP + '/' + file), file);
  const upload = await fetch('https://api-cloud.browserstack.com/app-automate/upload', {
    method: 'POST', body: form, headers, signal: AbortSignal.timeout(180000),
  });
  assert(upload.ok, 'Upload failed with HTTP ' + upload.status);
  const { app_url: app } = await upload.json();
  assert.match(app, /^bs:\/\//);
  async function request(path, body, method = body === undefined ? 'GET' : 'POST') {
    const response = await fetch('https://hub-cloud.browserstack.com/wd/hub/session' + path, {
      method, body: JSON.stringify(body), headers: { ...headers, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(180000),
    });
    assert(response.ok, method + ' ' + path + ' returned HTTP ' + response.status);
    return response.status === 204 ? null : (await response.json()).value;
  }
  const report = await verify(target, revision, runUrl, async (name, mode, run) => {
    const { sessionId, capabilities } = await request('', { capabilities: { alwaysMatch: {
      platformName: ios ? 'iOS' : 'Android',
      'appium:deviceName': name, 'appium:app': app,
      'appium:automationName': ios ? 'XCUITest' : 'UiAutomator2',
      'bstack:options': { buildName: 'Tron ' + revision, sessionName: target + ' ' + mode, realMobile: true },
    } } });
    assert(sessionId);
    const prefix = '/' + encodeURIComponent(sessionId);
    const driver = appium((path, body) => request(prefix + path, body), ios);
    try {
      const model = capabilities['appium:deviceName'] || capabilities.deviceName;
      const version = capabilities['appium:platformVersion'] || capabilities.platformVersion;
      assert(model && version, 'Device metadata unavailable');
      console.log('Testing', target, mode, model, version, sessionId);
      await run(driver);
      await driver.execute('setSessionStatus', { status: 'passed', reason: 'Kitchen assertions passed' });
      return model + ' / ' + (ios ? 'iOS ' : 'Android ') + version;
    } catch (error) {
      await driver.execute('setSessionStatus', { status: 'failed', reason: 'Kitchen checks failed' }).catch(() => {});
      throw error;
    } finally {
      await request(prefix, undefined, 'DELETE');
    }
  });
  await writeFile(target + '.json', JSON.stringify(report, null, 2) + '\n');
}

if (import.meta.main) await main(process.env);
