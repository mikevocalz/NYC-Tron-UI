# Expo Select presentation and accessible help

Native Select uses a SwiftUI Picker or Compose exposed dropdown for a declared
value. The visible caption remains the field label. A caller can give the
picker a separate accessible name and supply instructions through
`accessibilityHint`. The current error, or the normal hint when there is no
error, is included in the picker's help. Identical instructions are not
repeated.

```tsx
import { Select } from '@nyc-tron/expo-controls/Select';

<Select
  label="Transit"
  accessibilityLabel="Transit mode"
  accessibilityHint="Pick the service you plan to use"
  options={[{ value: 'rail', label: 'Rail' }, { value: 'bus', label: 'Bus' }]}
  value={mode}
  onValueChange={setMode}
  style={{ alignSelf: 'stretch' }}
  testID="transit-mode"
/>
```

`className` and `style` apply to the surrounding field. `testID` selects the
interactive picker. The wrapper and picker serve different purposes. Set
`unstyled` or supply `triggerClassName` to use the token combobox instead of
silently losing trigger styling in a platform picker. An undeclared value and
a disabled option other than the selected one also use the combobox.

On iOS, the Picker keeps its display label and receives caller overrides
through Expo UI's `accessibilityLabel` and `accessibilityHint` modifiers. On Android, the anchor's
`semantics` modifier receives a content description with the label and help.
These are defined in Expo UI 58.0.28's `src/swift-ui/modifiers/index.ts` and
`src/jetpack-compose/modifiers/index.ts`. The selected text stays the anchor's
value. Presenter wiring is covered by an element fixture. The exact spoken
order on VoiceOver or TalkBack and platform touch targets are not verified.
