import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { join, resolve, sep } from 'node:path';
import { verifyInstalledConsumer } from './prepare-consumer.mjs';

const [consumerPath, webPath, tools, output, engine = 'chromium', ...extra] = process.argv.slice(2);
if (!consumerPath || !webPath || !tools || !output || extra.length || !['chromium', 'firefox', 'webkit'].includes(engine)) {
  throw new Error('Usage: overlay-web-proof.mjs <installed-consumer> <web-export> <tools> <new-output-dir> [chromium|firefox|webkit]');
}
const require = createRequire(join(resolve(tools), 'package.json'));
const browserType = require('playwright')[engine];
const handler = require('serve-handler');
const consumer = realpathSync(consumerPath);
const web = realpathSync(webPath);
assert.ok(web.startsWith(consumer + sep), 'Web export belongs to the installed consumer');
const candidate = verifyInstalledConsumer(consumer);
const digest = filename => createHash('sha256').update(readFileSync(filename)).digest('hex');
const out = resolve(output);
mkdirSync(out);
const server = createServer((req, res) => handler(req, res, { public: web }));
await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
const root = `http://127.0.0.1:${server.address().port}`;
const cases = [];
const captures = [];
const assertions = { passed: 0, failed: 0 };
const checks = [];
let browser, page, current = 'browser initialization', failure;
const check = (name, fn) => {
  try { fn(); assertions.passed++; checks.push({ phase: current, name, result: 'passed' }); }
  catch (error) { assertions.failed++; checks.push({ phase: current, name, result: 'failed', error: error.message }); throw error; }
};
const contains = (actual, expected) => assert.ok(actual.includes(expected), `Expected ${JSON.stringify(actual)} to include ${JSON.stringify(expected)}`);
const capture = async file => {
  await page.screenshot({ path: join(out, file) });
  captures.push({ file, sha256: digest(join(out, file)) });
};
try {
  const executablePath = engine === 'chromium' && process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  browser = await browserType.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  page = await browser.newPage({ viewport: { width: 390, height: 800 }, reducedMotion: 'reduce' });
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  const one = (id) => page.getByTestId(id);
  const named = (role, name) => page.getByRole(role, { name, exact: true });
  const ready = async (locator) => locator.waitFor({ state: 'visible', timeout: 5000 });
  const gone = async (locator) => locator.waitFor({ state: 'hidden', timeout: 5000 });
  const height = async (value) => {
    await page.waitForFunction(h => Math.abs(document.querySelector('[data-testid="kitchen-route-sheet-panel"]').getBoundingClientRect().height - h) <= 1, value, { timeout: 5000 });
    return (await one('kitchen-route-sheet-panel').boundingBox()).height;
  };

  current = 'Sheet / direct';
  await page.goto(root);
  await ready(one('fixture-Overlays'));
  const scope = await one('fixture-Overlays').innerText();
  check('Overlay import scope is explicitly direct-only', () => contains(scope, 'These examples use direct imports in both import modes.'));
  const opener = one('kitchen-sheet-open-half');
  // WebKit may leave pointer-activated buttons unfocused. Establish the
  // focus origin explicitly before checking restoration after dismissal.
  await opener.focus();
  await opener.click();
  const sheet = named('dialog', 'Plan a route');
  await ready(sheet);
  const half = await height(400);
  check('Controller opens the named sheet at half height', () => assert.equal(half, 400));
  const departure = one('kitchen-sheet-departure'), destination = one('kitchen-sheet-destination');
  await departure.fill('Grand Army Plaza');
  await destination.fill('Brooklyn Museum');
  await one('kitchen-sheet-snap-full').click();
  const full = await height(800);
  check('Controller changes the rendered detent to full height', () => assert.equal(full, 800));
  const retained = [await departure.inputValue(), await destination.inputValue()];
  check('Draft inputs survive a snap', () => assert.deepEqual(retained, ['Grand Army Plaza', 'Brooklyn Museum']));
  await one('kitchen-sheet-snap-half').click();
  const collapsed = await height(400);
  check('Controller returns the sheet to half height', () => assert.equal(collapsed, 400));
  await destination.click();
  await page.evaluate(() => {
    Object.defineProperty(window.visualViewport, 'height', { configurable: true, value: 470 });
    window.visualViewport.dispatchEvent(new Event('resize'));
  });
  const keyboardHeight = await height(235);
  check('Half-height detent recalculates against a simulated visual viewport', () => assert.equal(keyboardHeight, 235));
  const geometry = await page.evaluate(() => {
    const panel = document.querySelector('[data-testid="kitchen-route-sheet-panel"]').getBoundingClientRect();
    const active = document.activeElement.getBoundingClientRect();
    return { panelBottom: panel.bottom, activeBottom: active.bottom, activeTop: active.top };
  });
  check('Panel stays above simulated keyboard', () => assert.ok(geometry.panelBottom <= 471));
  check('Focused input stays in the visible sheet', () => assert.ok(geometry.activeBottom <= 471 && geometry.activeTop >= 0));
  await capture('sheet-visual-viewport.png');
  await page.evaluate(() => {
    delete window.visualViewport.height;
    window.visualViewport.dispatchEvent(new Event('resize'));
  });
  await one('kitchen-sheet-dismiss').click();
  await gone(sheet);
  const sheetVisible = await sheet.isVisible();
  check('Explicit controller dismiss closes the named sheet', () => assert.equal(sheetVisible, false));
  const closedText = await one('kitchen-sheet-result').innerText();
  check('Close callback updates the fixture', () => contains(closedText, 'Route sheet is closed.'));
  const openerFocused = await opener.evaluate(el => el === document.activeElement);
  check('Focus returns to the initiating action', () => assert.equal(openerFocused, true));
  await one('kitchen-sheet-open-full').click();
  await ready(sheet);
  const openedFull = await height(800);
  check('Controller can present directly to full height', () => assert.equal(openedFull, 800));
  await one('kitchen-sheet-save').click();
  await gone(sheet);
  const plan = 'Route added: Grand Army Plaza to Brooklyn Museum.';
  const planText = await one('kitchen-sheet-result').innerText();
  check('Save reads the draft and dismisses from the installed sheet', () => contains(planText, plan));
  cases.push({ component: 'Sheet', specifier: '@nyc-tron/ui/components/overlays/Sheet', passed: true,
    measurements: { half, full, collapsed, keyboardHeight, openedFull, simulatedKeyboardViewportHeight: 470, ...geometry } });

  current = 'Dialog / direct';
  const reviewTrigger = one('kitchen-dialog-open');
  await reviewTrigger.focus();
  await reviewTrigger.click();
  const dialog = named('dialog', 'Route review');
  await ready(dialog);
  const headings = await dialog.getByRole('heading', { name: 'Route review' }).count();
  check('Titleless dialog exposes the name without a visible matching heading', () => assert.equal(headings, 0));
  const dialogBody = await dialog.innerText();
  check('Rendered panel shows the route saved from Sheet', () => contains(dialogBody, plan));
  await capture('titleless-dialog.png');
  await dialog.getByRole('button', { name: 'Close review', exact: true }).click();
  await gone(dialog);
  const dialogResult = await one('kitchen-dialog-result').innerText();
  check('Explicit close emits the action reason', () => assert.equal(dialogResult, 'Review closed with Close review.'));
  const reviewFocused = await reviewTrigger.evaluate(el => el === document.activeElement);
  check('Titleless dialog restores focus to its trigger', () => assert.equal(reviewFocused, true));
  cases.push({ component: 'Dialog', specifier: '@nyc-tron/ui/components/overlays/Dialog', passed: true });

  current = 'AlertDialog in full-screen route / direct';
  await one('kitchen-alert-route-open').click();
  const route = one('kitchen-alert-route'), draft = one('kitchen-alert-route-draft'), discard = one('kitchen-alert-request');
  await ready(route);
  await one('kitchen-alert-route-host').waitFor({ state: 'attached' });
  const initiallyDisabled = await discard.isDisabled();
  check('Discard is disabled until there is a draft', () => assert.equal(initiallyDisabled, true));
  const draftText = 'Visit the sculpture court';
  await draft.fill(draftText);
  await discard.click();
  const confirm = named('alertdialog', 'Discard the route plan?');
  await ready(confirm);
  const routeAlive = await route.isVisible();
  check('App-requested alert presents while the full-screen route is still mounted', () => assert.equal(routeAlive, true));
  await capture('route-alert.png');
  await confirm.getByRole('button', { name: 'Keep editing', exact: true }).click();
  await gone(confirm);
  const cancelResult = await one('kitchen-alert-result').innerText(), canceledDraft = await draft.inputValue();
  check('Cancel leaves the editor and its draft open', () => {
    assert.equal(cancelResult, 'Discard canceled. The route draft was kept.');
    assert.equal(canceledDraft, draftText);
  });
  await discard.click();
  await ready(confirm);
  await confirm.getByRole('button', { name: 'Discard route plan', exact: true }).click();
  await gone(confirm);
  const discardResult = await one('kitchen-alert-result').innerText(), confirmedDraft = await draft.inputValue();
  check('Confirm clears only the draft without dismissing the route', () => {
    assert.equal(discardResult, 'The route draft was discarded.');
    assert.equal(confirmedDraft, '');
  });
  await one('kitchen-alert-route-close').click();
  await gone(route);
  const routeVisible = await route.isVisible();
  check('Route itself closes through its own close action', () => assert.equal(routeVisible, false));
  cases.push({ component: 'AlertDialog', specifier: '@nyc-tron/ui/components/overlays/AlertDialog', passed: true });
  check('No browser page errors occurred', () => assert.deepEqual(pageErrors, []));
} catch (error) {
  failure = { phase: current, message: error.message };
  if (page) await capture('failure.png').catch(() => {});
  console.error(error);
} finally {
  const report = { status: failure ? 'failed' : 'passed', platform: 'web', mode: 'direct', candidate,
    fixtureSha256: digest(join(consumer, 'overlay-fixtures.tsx')), sourceSha256: digest(new URL(import.meta.url)),
    engine, browser: browser?.version(), assertions, cases, checks, captures, failure,
    limits: ['Overlay fixture results are separate from the release-readiness receipts.', 'Keyboard viewport was simulated.', 'No iOS or Android native execution, physical keyboard, or screen reader tested.', 'No assertions about the original five contracts or root import mode.'] };
  writeFileSync(join(out, 'results.json'), JSON.stringify(report, null, 2) + '\n');
  if (browser) await browser.close();
  await new Promise(done => server.close(done));
  console.log(`Overlay web fixture: ${report.status}; ${assertions.passed} passed assertions; proof: ${out}`);
  if (failure) process.exitCode = 1;
}
