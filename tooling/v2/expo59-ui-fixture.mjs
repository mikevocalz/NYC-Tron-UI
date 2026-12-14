import { copyFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function installExpo59UIFixture(destination) {
  copyFileSync(new URL('./expo59-ui-fixture.tsx', import.meta.url), join(destination, 'Expo59UI.tsx'));
  // Keep the baseline kitchen source and receipt contract intact. Only the
  // generated SDK 59 consumer gets a second surface for the native leaf probes.
  writeFileSync(join(destination, 'index.js'), [
    "import { registerRootComponent } from 'expo';",
    "import { createElement } from 'react';",
    "import App from './App';",
    "import { Expo59QualificationApp } from './Expo59UI';",
    'registerRootComponent(() => createElement(Expo59QualificationApp, { Main: App }));',
    '',
  ].join('\n'));
}
