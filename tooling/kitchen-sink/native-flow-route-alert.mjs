import { isMainModule } from '../library-components.mjs';
import { APP_ID } from './contracts.mjs';

export const ROUTE_ALERT_DRAFT = 'Meet at the station';
export const ROUTE_ALERT_SCREENSHOTS = Object.freeze(['route-alert-presented', 'route-alert-cleared']);

// System alert actions are SwiftUI controls, not React Native testIDs.
const exact = text => JSON.stringify('^' + text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$');
const alertTitle = 'Discard the route plan?';
const routeDraft = 'kitchen-alert-route-draft';
const request = 'kitchen-alert-request';
const route = 'kitchen-alert-route';
const result = 'kitchen-alert-result';

export function routeAlertNativeFlow(platform = 'ios') {
  if (platform !== 'ios' && platform !== 'android') throw new Error('Route alert flow requires iOS or Android');
  const flow = [`appId: ${APP_ID}`, `name: Kitchen sink ${platform} route confirmation`, '---',
    '- launchApp:', '    clearState: true',
    '- extendedWaitUntil:', '    visible:', '      id: alias-result', '    timeout: 90000',
    '- scrollUntilVisible:', '    element:', '      id: kitchen-alert-route-open', '    direction: DOWN',
    // The last button cannot reach the center at the bottom scroll limit.
    '    timeout: 30000', '    visibilityPercentage: 100', '    centerElement: false',
    '- tapOn:', '    id: kitchen-alert-route-open'];
  const visibleId = (id, text, extra = []) => flow.push('- assertVisible:', `    id: ${id}`,
    ...(text ? [`    text: ${exact(text)}`] : []), ...extra.map(value => '    ' + value));
  const waitForText = text => flow.push('- extendedWaitUntil:', '    visible:', `      text: ${exact(text)}`, '    timeout: 15000');
  const seeText = text => flow.push('- assertVisible:', `    text: ${exact(text)}`);
  const missingText = text => flow.push('- assertNotVisible:', `    text: ${exact(text)}`);
  const tapId = id => flow.push('- tapOn:', `    id: ${id}`);
  const tapText = text => flow.push('- tapOn:', `    text: ${exact(text)}`);
  const expectSystemAlert = () => {
    waitForText(alertTitle);
    seeText('Keep editing');
    seeText('Discard route plan');
  };

  visibleId(route);
  visibleId(request, undefined, ['enabled: false']);
  tapId(routeDraft);
  flow.push(`- inputText: ${JSON.stringify(ROUTE_ALERT_DRAFT)}`);
  if (platform === 'ios') flow.push('- tapOn:', '    id: ^Return$', '- assertNotVisible:', '    id: ^UIKeyboardLayoutStar Preview$');
  else flow.push('- hideKeyboard');
  visibleId(routeDraft, ROUTE_ALERT_DRAFT);

  tapId(request);
  expectSystemAlert();
  flow.push(`- takeScreenshot: ${ROUTE_ALERT_SCREENSHOTS[0]}`);
  tapText('Keep editing');
  missingText(alertTitle);
  visibleId(route);
  visibleId(result, 'Discard canceled. The route draft was kept.');
  visibleId(routeDraft, ROUTE_ALERT_DRAFT);
  visibleId(request, undefined, ['enabled: true']);

  tapId(request);
  expectSystemAlert();
  tapText('Discard route plan');
  missingText(alertTitle);
  visibleId(route);
  visibleId(result, 'The route draft was discarded.');
  visibleId(routeDraft);
  // Match the same input by ID and value to prove the old draft is absent,
  // then verify the app can no longer request a discard from that field.
  flow.push('- assertNotVisible:', `    id: ${routeDraft}`, `    text: ${exact(ROUTE_ALERT_DRAFT)}`);
  visibleId(request, undefined, ['enabled: false']);
  flow.push(`- takeScreenshot: ${ROUTE_ALERT_SCREENSHOTS[1]}`);
  return flow.join('\n') + '\n';
}

if (isMainModule(import.meta.url)) process.stdout.write(routeAlertNativeFlow(process.argv[2]));
