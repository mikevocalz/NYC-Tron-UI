import { closeHostedPixelLauncher, kitchenLaunchWith, waitForPixelLauncher } from './native-launch.mjs';
import { isMainModule } from '../library-components.mjs';
import { APP_ID, DRAFT, MODES } from './contracts.mjs';

export function nativeFlow(mode, { hostedAndroid = false, platform } = {}) {
  if (!MODES.includes(mode)) throw new Error('Choose direct or root imports');
  const launcherAction = hostedAndroid ? closeHostedPixelLauncher : waitForPixelLauncher;
  const flow = [`appId: ${APP_ID}`, `name: Kitchen sink ${mode} imports`, '---', ...kitchenLaunchWith(launcherAction),
    '- assertVisible: "10 public imports resolve to 5 component identities."'];
  const visible = (id, text, extra = []) => flow.push('- assertVisible:', `    id: ${id}`, ...(text ? [`    text: ${JSON.stringify(text)}`] : []), ...extra.map(s => '    ' + s));
  const seek = (selector, direction, forTap) => {
    // On a busy simulator one field lookup and swipe took 56 seconds.
    // Allow the next lookup to confirm placement before typing.
    const timeout = platform === 'ios' && selector === 'id: field-editable' ? 120000 : 30000;
    flow.push('- scrollUntilVisible:', '    element:', `      ${selector}`, `    direction: ${direction}`,
      `    timeout: ${timeout}`, '    visibilityPercentage: 100', `    centerElement: ${forTap}`);
  };
  const railSelector = text => `text: ${JSON.stringify(`^${text}$`)}`;
  const scroll = (id, direction = 'DOWN') => seek(`id: ${id}`, direction, false);
  const scrollRailItem = (text, direction = 'DOWN') => seek(railSelector(text), direction, false);
  const tap = id => flow.push('- tapOn:', `    id: ${id}`);
  // Couple positioning to the next action; inspections never request centering.
  const scrollAndTap = (id, direction = 'DOWN') => { seek(`id: ${id}`, direction, true); tap(id); };
  const scrollAndTapRailItem = (text, direction = 'DOWN') => { seek(railSelector(text), direction, true); flow.push('- tapOn:', `    text: ^${text}$`); };
  const position = side => flow.push('- assertVisible:', '    text: ^Shell Editor$', `    ${side}Of:`, '      id: shell-draft');
  tap(`imports-${mode}`);
  // The launcher can redisplay its system dialog during the mode tap.
  // Never replay the input or skip the resulting application assertion.
  flow.push(...launcherAction);
  visible('imports-result', `Rendering: ${mode} imports`);
  scrollAndTap('button-primary'); scroll('button-result'); visible('button-result', 'Press count: 1');
  // The result is below the button rows. Return to their start once, then
  // traverse forward in fixture order across wrapped phone layouts.
  scroll('button-primary', 'UP');
  for (const variant of ['secondary', 'ghost', 'danger']) { scroll(`button-${variant}`); visible(`button-${variant}`); }
  scroll('button-disabled'); visible('button-disabled', undefined, ['enabled: false']); scroll('button-loading'); visible('button-loading', undefined, ['enabled: false']);
  scroll('button-small'); visible('button-small');
  for (const surface of ['raised', 'sunken', 'transparent']) { scroll(`card-${surface}`); visible(`card-${surface}`); }
  scrollAndTap('field-editable'); flow.push(`- inputText: ${JSON.stringify(DRAFT)}`,
    '- runFlow:', '    when:', '      platform: iOS', '    commands:',
    '      - tapOn:', '          id: ^Return$',
    '      - assertNotVisible:', '          id: ^UIKeyboardLayoutStar Preview$',
    '- runFlow:', '    when:', '      platform: Android', '    commands:', '      - hideKeyboard');
  scroll('draft-result'); visible('draft-result', `Draft: ${DRAFT}`);
  scroll('field-error'); visible('field-error'); flow.push('- assertVisible: "Enter a project name before continuing."');
  scroll('field-disabled'); visible('field-disabled', 'Reference project', ['enabled: false']);
  scrollAndTapRailItem('Editor'); scroll('rail-result'); visible('rail-result', 'Selected: editor'); scrollRailItem('Editor', 'UP'); flow.push('- assertVisible:', '    text: ^Editor$', '    selected: true');
  scrollRailItem('Unavailable'); flow.push('- assertVisible:', '    text: ^Unavailable$', '    enabled: false');
  scrollAndTap('rail-collapse', 'UP'); scroll('rail-result'); visible('rail-result', 'Selected: editor');
  scrollAndTap('shell-edge'); scroll('shell-result'); visible('shell-result', 'Physical edge: left; text: LTR');
  scrollAndTap('shell-rtl', 'UP'); scroll('shell-result'); visible('shell-result', 'Physical edge: left; text: RTL');
  scroll('shell-draft'); visible('shell-draft', DRAFT); position('left');
  scrollAndTap('shell-edge', 'UP'); scroll('shell-result'); visible('shell-result', 'Physical edge: right; text: RTL');
  scroll('shell-draft'); visible('shell-draft', DRAFT);
  position('right');
  flow.push(`- takeScreenshot: kitchen-${mode}-retained-shell`);
  return flow.join('\n') + '\n';
}
if (isMainModule(import.meta.url)) console.log(nativeFlow(process.argv[2]));
