import { launchKitchen } from './native-launch.mjs';
import { isMainModule } from '../library-components.mjs';
import { APP_ID } from './contracts.mjs';

export const SHEET_DIALOG_SCREENSHOTS = Object.freeze(['sheet-half', 'sheet-full', 'sheet-keyboard-action', 'titleless-dialog']);
export const sheetFrames = ['sheet-half', 'sheet-full', 'sheet-half-repeat', 'sheet-full-repeat'];
export const sheetScreenshots = () => [...sheetFrames, ...SHEET_DIALOG_SCREENSHOTS.slice(2)];
export const SHEET_DRAFT = Object.freeze({ departure: 'Oak Square', destination: 'Town Hall' });
const exact = text => '^' + text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$';
const quote = JSON.stringify;

export function sheetDialogNativeFlow(platform = 'ios') {
  if (platform !== 'ios' && platform !== 'android') throw new Error('Sheet and Dialog flow requires iOS or Android');
  const flow = [`appId: ${APP_ID}`, `name: Kitchen sink ${platform} Sheet and Dialog`, '---',
    ...launchKitchen];
  const add = (...lines) => flow.push(...lines);
  const tap = id => add('- tapOn:', `    id: ${id}`);
  const id = (command, target) => add(`- ${command}:`, `    id: ${quote(target)}`);
  const text = (command, label) => add(`- ${command}:`, `    text: ${quote(exact(label))}`);
  const value = (element, expected) => add('- assertVisible:', `    id: ${element}`, `    text: ${quote(exact(expected))}`);
  const waitValue = (element, regex) => add('- extendedWaitUntil:', '    visible:', `      id: ${element}`,
    `      text: ${quote(regex)}`, '    timeout: 15000');
  const scroll = (target, direction = 'DOWN', center = false) => add('- scrollUntilVisible:', '    element:',
    `      id: ${target}`, `    direction: ${direction}`, '    timeout: 30000', '    visibilityPercentage: 100', `    centerElement: ${center}`);
  const scrollTap = (target, direction) => { scroll(target, direction, false); tap(target); };
  const snap = (index, requested) => {
    tap(`kitchen-sheet-snap-${index}`);
    waitValue('kitchen-sheet-height-request', exact('Requested height: ' + requested));
  };
  const frame = sequence => {
    add('- waitForAnimationToEnd:', '    timeout: 10000');
    tap('kitchen-sheet-measure');
    waitValue('kitchen-sheet-frame', `^Sheet frame ${sequence}: -?[0-9]+,[1-9][0-9]*$`);
  };
  const capture = name => add(`- takeScreenshot: ${name}`);
  // AndroidDriver.isKeyboardVisible uses this Google IME resource prefix.
  // iOS uses the same Return key targeted by the baseline installed flow.
  const keyboard = platform === 'ios' ? '^Return$' : '^com\\.google\\.android\\.inputmethod\\.latin:id/.+$';
  const sheet = 'kitchen-route-sheet', save = 'kitchen-sheet-save';
  const result = 'Route added: ' + SHEET_DRAFT.departure + ' to ' + SHEET_DRAFT.destination + '.';

  tap('jump-sheets');
  scrollTap('kitchen-sheet-open-half');
  text('assertVisible', 'Plan a route');
  waitValue('kitchen-sheet-height-request', exact('Requested height: Half height'));
  frame(1);
  capture(SHEET_DIALOG_SCREENSHOTS[0]);
  snap('full', 'Full height');
  frame(2);
  // The content root can stay at window-local zero. native-proof verifies
  // all four native positions directly from the captured drag handles.
  capture(SHEET_DIALOG_SCREENSHOTS[1]);
  snap('half', 'Half height');
  frame(3);
  capture(sheetFrames[2]);
  snap('full', 'Full height');
  add('- waitForAnimationToEnd:', '    timeout: 10000');
  scrollTap('kitchen-sheet-dismiss');
  id('assertNotVisible', sheet);
  scroll('kitchen-sheet-result');
  value('kitchen-sheet-result', 'Route sheet is closed. No route added.');

  scrollTap('kitchen-sheet-open-full', 'UP');
  frame(4);
  capture(sheetFrames[3]);
  id('assertNotVisible', keyboard);
  scrollTap('kitchen-sheet-departure');
  id('assertVisible', keyboard);
  add(`- inputText: ${quote(SHEET_DRAFT.departure)}`);
  value('kitchen-sheet-departure', SHEET_DRAFT.departure);
  // XCTest can report Destination as visible behind the keyboard. A tap
  // there leaves Starting point focused and appends the second value to it.
  scroll('kitchen-sheet-destination', 'DOWN', platform === 'ios');
  tap('kitchen-sheet-destination');
  id('assertVisible', keyboard);
  add(`- inputText: ${quote(SHEET_DRAFT.destination)}`);
  value('kitchen-sheet-destination', SHEET_DRAFT.destination);
  id('assertVisible', keyboard);
  // The action must start out of view. A scroll followed by an already-visible
  // button would not establish that the keyboard stayed up during scrolling.
  id('assertNotVisible', save);
  // On iOS the accessibility tree includes buttons covered by the software keyboard.
  // Center the target in the upper, unobscured part of the pinned simulator.
  scroll(save, 'DOWN', platform === 'ios');
  id('assertVisible', keyboard);
  id('assertVisible', save);
  capture(SHEET_DIALOG_SCREENSHOTS[2]);
  tap(save);
  id('assertNotVisible', sheet);
  id('assertNotVisible', keyboard);
  scroll('kitchen-sheet-result');
  value('kitchen-sheet-result', 'Route sheet is closed. ' + result);

  scrollTap('kitchen-dialog-open');
  id('assertVisible', 'kitchen-titleless-dialog');
  text('assertVisible', result);
  text('assertVisible', 'Close review');
  capture(SHEET_DIALOG_SCREENSHOTS[3]);
  text('tapOn', 'Close review');
  id('assertNotVisible', 'kitchen-titleless-dialog');
  scroll('kitchen-dialog-result');
  value('kitchen-dialog-result', 'Review closed with Close review.');
  return flow.join('\n') + '\n';
}

if (isMainModule(import.meta.url)) process.stdout.write(sheetDialogNativeFlow(process.argv[2]));
