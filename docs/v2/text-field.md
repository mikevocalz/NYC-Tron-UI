# TextField input contract

DVNT needs to show a short field label while supplying a more specific accessible name and hint. The kitchen-sink form also needs the default visible label, helper fallback, error announcement and read-only example to keep working.

## Reference patterns

Mobbin returned an error in this session. These published component references were reviewed separately and are not Mobbin screenshots.

- Keep the visible label, hint and validation message separate. GOV.UK associates descriptions with the input without using them as its name. [GOV.UK text input](https://design-system.service.gov.uk/components/text-input/)
- Keep the label and input independently stylable. USWDS applies a label class to the label and the text-input class to the control. [USWDS text input](https://designsystem.digital.gov/components/text-input/)
- Keep field guidance and errors authorable separately. React Spectrum lets the application supply a description and validation copy. [React Spectrum TextField](https://react-spectrum.adobe.com/react-spectrum/TextField.html)

## Handoff and migration

`className`, `inputClassName`, `style`, `testID` and `ref` now target the same React Native `TextInput`. Use `labelClassName` for the visible label. If an rc.3 `className` styled the outer layout, move that class to a surrounding `View`.

```tsx
import { View } from "react-native";
import { TextField } from "@nyc-tron/ui/components/TextField";

export function ReceiptEmail() {
  return (
    <View {...{ className: "w-full" }}>
      <TextField
        id="receipt-email"
        label="Email"
        accessibilityLabel="Email for receipts"
        accessibilityHint="Use an inbox you can check."
        helperText="Your address is not shown on your profile."
        autoComplete="email"
        defaultValue=""
        className="tracking-wide"
        testID="receipt-email"
      />
    </View>
  );
}
```

The anatomy stays label, optional start adornment and input, then helper or error. The caller’s name or label reference takes precedence over the generated label association. An explicit hint replaces the default native hint. On web it becomes a description alongside any caller-supplied description references. A visible error remains associated on web and keeps its existing live-region announcement. This change adds no default copy.

The default recipe keeps the `min-h-11` input and `min-h-12` field frame. Spacing uses utilities, and colors still use `text-text`, `text-text-muted`, `text-danger`, `bg-surface-sunken`, `border-border` and `border-danger`. No color, geometry constant, breakpoint, animation, or focus treatment was added. The existing controlled and default-value inputs, read-only, and error states keep the same React Native host behavior. Caller-provided styles remain the caller’s responsibility.

The React Native host is retained for the existing input ref and event contract. At the pinned `@expo/ui@58.0.28`, `src/universal/TextInput/types.ts` declares `onSubmitEditing(text: string)` and `ObservableState` selection. Those differ from the event and selection props inherited by Tron’s public `TextFieldProps`. Switching hosts here would change that contract.

## Verification and limits

Chromium reproduced the name, description and styling failures before the fix. Six targeted Chromium checks passed after the fix, including forward Tab, ref focus, editing an uncontrolled value, the 44 CSS px input minimum, and the error-to-helper transition. Three source and mocked-native checks passed, and the UI package typecheck passed.

| Browser fixture theme | Input text | Label | Helper | Error |
| --- | ---: | ---: | ---: | ---: |
| Light | 16.01:1 | 16.01:1 | 5.54:1 | 5.91:1 |
| Dark | 15.31:1 | 15.31:1 | 7.90:1 | 8.01:1 |

The visible form copy stays readable and the caller can name the actual input without targeting a wrapper or removing the label. The fixture measurements cover the tested colors only. Forced colors, RTL, simulator and hardware rendering, VoiceOver and TalkBack speech, installed-tarball behavior, and spatial presentation were not verified here. The mock checks prove prop forwarding to React Native, not what a native accessibility service speaks.
