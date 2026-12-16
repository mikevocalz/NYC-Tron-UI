// A cold AVD may put the Pixel Launcher ANR over an already running app.
// Only select Wait for that exact system dialog. An app ANR must still fail.
export const launchKitchen = [
  '- launchApp:', '    clearState: true',
  '- runFlow:',
  '    when:',
  '      platform: Android',
  '      visible:',
  '        id: "^android:id/alertTitle$"',
  '        text: "^Pixel Launcher isn\'t responding$"',
  '    commands:',
  '      - tapOn:',
  '          id: "^android:id/aerr_wait$"',
  '          text: "^Wait$"',
  '- extendedWaitUntil:', '    visible:', '      id: alias-result', '    timeout: 90000',
];
