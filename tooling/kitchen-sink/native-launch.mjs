import { APP_ID } from './contracts.mjs';

// After a clean simulator launch, SpringBoard can leave the app in the
// switcher. Its card can also disappear as the app takes focus, so wait
// for the animation and look up the exact scene again before tapping.
const sceneId = APP_ID.replaceAll('.', '[.]');
const card = '"^card:' + sceneId + ':sceneID:' + sceneId + '-default$"';
export const resumeKitchenScene = [
  '- runFlow:', '    when:', '      platform: iOS', '      visible:',
  '        id: ' + card, '    commands:',
  '      - waitForAnimationToEnd:', '          timeout: 10000',
  '      - runFlow:', '          when:', '            visible:', '              id: ' + card,
  '          commands:', '            - tapOn:', '                id: ' + card,
];

// A cold AVD may put the Pixel Launcher ANR over an already running app.
// An app ANR must still fail. Keep the title and system control checks together.
const launcherDialog = [
  '- runFlow:',
  '    when:',
  '      platform: Android',
  '      visible:',
  '        id: "^android:id/alertTitle$"',
  '        text: "^Pixel Launcher isn\'t responding$"',
  '    commands:',
  '      - tapOn:',
];
export const waitForPixelLauncher = [
  ...launcherDialog,
  '          id: "^android:id/aerr_wait$"',
  '          text: "^Wait$"',
];
// On the disposable CI image, Wait repeatedly reopens the same launcher
// dialog during subsequent scrolls. End only the unresponsive launcher.
export const closeHostedPixelLauncher = [
  ...launcherDialog,
  '          id: "^android:id/aerr_close$"',
  '          text: "^Close app$"',
];
export const kitchenLaunchWith = launcherAction => [
  '- launchApp:', '    clearState: true',
  ...launcherAction,
  ...resumeKitchenScene,
  '- extendedWaitUntil:', '    visible:', '      id: alias-result', '    timeout: 90000',
];
export const launchKitchen = kitchenLaunchWith(waitForPixelLauncher);
