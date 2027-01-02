# Installation

Add the published core and UI tarballs to a new or existing Expo app with one install command.

## Create an app

NYC-Tron 2.0.0 targets Expo SDK 59. If you already have an SDK 59 app, skip creation and run the install command from its root. Keep the existing runtime, navigation and window contract.

```sh
npx create-expo-app@5.0.0 my-app --template blank-typescript@59.0.5
cd my-app
```

## Install the release

These archives install 2.0.0. Check [GitHub Releases](https://github.com/mikevocalz/NYC-Tron-UI/releases) for the published versions. To test a source checkout instead, run `pnpm install --frozen-lockfile` and `pnpm pack:release`, then install the matching core and UI tarballs from `release-packs/` in your app.

npm 12 requires `--allow-remote=all` for remote tarballs; npm 11 ignores the flag. Use npm for these URLs rather than `expo install`: the tested Expo CLI path rejects remote URLs. The command updates `package.json` and the npm lockfile.

Core and UI are enough for Button. Some components need optional peers; inspect their import and platform notes before adding them.

```sh
npm install --allow-remote=all \
  https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v2.0.0/nyc-tron-core-2.0.0.tgz \
  https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v2.0.0/nyc-tron-ui-2.0.0.tgz
```

## Render Button

Copy this exact example to `App.tsx`. It introduces no React state. Fonts stay with your app. Colors, radius and density come from semantic tokens: import the optional default theme or define your own, as the theming guide shows, before treating this as your production styling.

```tsx
import { Button } from "@nyc-tron/ui/components/Button";

export default function App() {
  return <Button title="Hello" onPress={() => {}} />;
}
```

## Run your target

A development build is required for native modules that Expo Go does not include. Core UI components do not by themselves prove a native adapter is installed or measured.

If npm reports `ERESOLVE`, compare the app runtime and optional peer ranges with the support guide. Do not use `--legacy-peer-deps` to hide a mismatch.

```sh
npx expo start
# For web, add the Expo-compatible web peers first:
npx expo install react-native-web react-dom
npx expo start --web
```

- [Theming](theming.md)
- [Platform support](platform-support.md)
