# NYC-Tron UI on-device Storybook

Run the same nine Button stories used in the web explorer on iOS or Android.
The sample app uses the repository's Button source, Uniwind and the Tron light
and dark themes. Its npm install stays isolated from the release workspace.

From the repository root with Node 24.19 or newer, run

```sh
cd examples/storybook-native/app
npm ci
npm start
```

Open the project in a compatible Expo SDK 59 client. Press **a** to launch a
running Android emulator or **i** for the iOS Simulator on macOS. Choose
**UI → Button** and open **Controls** to edit the title, variant, size, disabled
state and loading state. Change the device appearance to check both themes.

Metro discovers the shared story in
`website/src/stories/Button.stories.tsx` and generates its local story index
at startup. Run `npm run bundle` from the app directory to export Android and
iOS bundles without a simulator. A bundle check does not test touch input,
screen readers or the rendered result on a device.
