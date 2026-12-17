# NYC-Tron on QNX

Mount [App.tsx](App.tsx) as a screen in a React Native QNX app. The app uses
the existing per-component imports. Keep the QNX Metro config and the patched
React Native public entry from the QNX starter. Its resolver asserts the
`qnx` export condition before generic React Native entries in Tron's maps.
Use React Native Text for ordinary text. The host owns Qt Quick rendering.

Install the core and UI archives and Zustand. Configure the app's semantic
token stylesheet for class-based controls. The sample uses the light preset
for explicit style props. The bundle check below does not run a Uniwind
stylesheet compiler or verify the rendered theme.

## Check the package graph

Use an installed [React Native QNX checkout](https://github.com/mikevocalz/react-native-qnx/tree/e085f55275bac02ee683268663520c5a26da1cf9)
with Node 26 and the pinned pnpm version in each checkout. From the Tron root
with its frozen dependencies installed, run the following in a fresh directory
for outputs.

```sh
out=$(mktemp -d)
pnpm build
node tooling/qnx-audit.mjs --json > "$out/audit.json"
node tooling/pack-release.mjs "$out/packs" --packages core,ui,expo-controls,geometry,icons,native-charts,native-controls,native-navigation,panes,reserved-regions,spatial
node tooling/qt-component-consumer.mjs "$out/packs" ../react-native-qnx "$out/example" --qnx-example
node tooling/qt-component-consumer.mjs "$out/packs" ../react-native-qnx "$out/catalog" --qnx-catalog
```

Run the smaller `example/qnx.bundle.js` on the host as `RNQnxPlayground`.
It uses only core and UI archives and a test-only theme for class names.
The catalog entry imports every registry row except the dedicated AppKit
and Windows Fabric packages and registers the settings screen as
`RNQnxPlayground`. The catalog is a dependency stress test. Use individual
imports in shipping apps. The receipt records archive and bundle hashes.
The 214 rows include aliases. The source audit covers 176 shared rows,
18 rows with additional dependencies and 20 desktop-only rows. These counts
do not measure component behavior.

## Check the host

Use Qt 6.12.1 LTS for current host acceptance. Record the SDK and device runtime versions separately.

1. On the Qt host and Pi 400, edit Studio and apply the new name. Clear the
   field and verify the validation message, disabled action and reset.
   Toggle visibility using pointer and keyboard. Check focus and text scaling.
2. Check Tab, Escape, cancel focus in destructive dialogs, sheet drags and
   dismissal with a physical keyboard and pointer. Check accessibility actions
   and spoken labels separately. Supply reserved regions through the provider
   when the shell has fold data.
3. Enable RNQNX_ENABLE_QT_RNSVG for charts, icons and the sRGB disc preview.
   Display P3 output is unverified. Enable RNQNX_ENABLE_QT_VIDEO and Qt
   Multimedia for video. The app must resolve @rn-qnx/react-native-qnx/qt
   from its QNX checkout. Check seeking, pause, end and unavailable media.
4. Supply DropZone with a documentSource and onDrop to pick URIs. For
   system drags, pass a dropSource that subscribes to the mounted view and
   returns a detach function. Set includeBase64 and pass readDataURL to
   read filtered URIs. The shell supplies these native services. Verify
   disposal during reads and cancellation on blur. GestureHandlerDrag
   uses Fabric responder events on QNX. NativePointerInput can receive
   pressure and tilt from a capable tablet host. Predictions are unavailable.
5. Record results per control with the build revision, host flags, target,
   input method and linked evidence. Keep host and physical results separate.

## Optional Qt host features

The [companion host](https://github.com/mikevocalz/react-native-qnx/pull/276) adds three opt-in CMake flags. Use
`RNQNX_ENABLE_CUTE_KEYBOARD` for the pinned software keyboard,
`RNQNX_ENABLE_TABLET_INPUT` for pen events and
`RNQNX_ENABLE_QT_DOCUMENTS` for local file selection and drops.
The latter requires the standalone single-thread host. Create one owner
per mounted screen and call `owner.dispose()` during cleanup.

```tsx
import { useEffect, useState } from 'react';
import { DropZone, type DropZoneProps } from '@nyc-tron/ui/components/files/DropZone';
import { createQtDocumentSources } from '@rn-qnx/react-native-qnx/qt/documents';

function ImportFiles({ onDrop }: Pick<DropZoneProps, 'onDrop'>) {
  const [owner, setOwner] = useState<ReturnType<typeof createQtDocumentSources>>();
  useEffect(() => {
    const sources = createQtDocumentSources();
    setOwner(sources);
    return () => sources.dispose();
  }, []);
  return owner ? (
    <DropZone documentSource={owner.documentSource} dropSource={owner.dropSource} onDrop={onDrop} />
  ) : null;
}
```

Calendar and time controls use Tron components, with interaction patterns
reviewed against KDE Kirigami Addons. AssetBrowser supports a virtualized
folder tree. Neither requires KDE libraries. Charts retain the existing SVG
path. KQuickCharts and KDDockWidgets are excluded pending target rendering
and licensing review. Desktop docking remains a separate capability.
