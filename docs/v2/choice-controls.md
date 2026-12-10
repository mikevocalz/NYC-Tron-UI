# Switch, Checkbox and Radio

Use Switch for a setting that takes effect immediately, Checkbox for an independent choice or a group summary, and Radio for one choice from several. A delivery preferences screen needs all three: send notifications, choose which updates to receive, and pick a delivery speed. The app owns the selected values.

```tsx
import { create } from "zustand";
import { Checkbox, type CheckedState } from "@nyc-tron/ui/components/forms/Checkbox";
import { Radio, RadioGroup } from "@nyc-tron/ui/components/forms/Radio";
import { Switch } from "@nyc-tron/ui/components/forms/Switch";

type DeliveryPreferences = {
  notifications: boolean;
  updates: CheckedState;
  speed: string;
};
const usePreferences = create<DeliveryPreferences>(() => ({
  notifications: true,
  updates: "indeterminate",
  speed: "standard",
}));

export function DeliveryOptions() {
  const { notifications, updates, speed } = usePreferences();

  return (
    <>
      <Switch label="Send delivery notifications" value={notifications}
        onValueChange={notifications => usePreferences.setState({ notifications })} />
      <Checkbox label="Receive all delivery updates" checked={updates}
        onCheckedChange={updates => usePreferences.setState({ updates })} />
      <RadioGroup label="Delivery speed" accessibilityLabel="Choose delivery speed"
        value={speed} onValueChange={speed => usePreferences.setState({ speed })}>
        <Radio value="standard" label="Standard" />
        <Radio value="express" label="Express" description="Arrives in one business day" />
      </RadioGroup>
    </>
  );
}
```

## What changed on web

The universal Expo controls draw a small track or box. The area around each graphic now activates the same value change and focuses the original input, without adding a Tab stop or changing what happens when the graphic itself is clicked. A disabled control has no active margin. Switch still toggles on Space. A mixed Checkbox becomes checked on activation and remains one input throughout the change.

RadioGroup's visible heading no longer overrides a supplied `accessibilityLabel` or `aria-label`. A caller-provided `aria-labelledby` still takes precedence. Without an override, the visible heading names the group. Within it, arrow keys continue to skip disabled options and select the next enabled choice.

The Expo control artwork and theme variables are unchanged. The minimum pointer area stays 44 CSS pixels. The source for the behavior is the installed `@expo/ui@58.0.28` implementation in `src/universal/Switch/index.tsx` and `src/universal/Checkbox/index.tsx`. Both attach keyboard behavior to a hidden HTML input and draw a smaller clickable graphic. The web expansion keeps those defaults rather than drawing a new switch or checkbox. [Switch pattern](https://www.w3.org/WAI/ARIA/apg/patterns/switch/) · [Checkbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/) · [Radio group pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/)

The Mobbin search returned `INVALID_ARGUMENT` for both requests. No Mobbin screen reference is asserted. The Chromium fixture covers hit area, focus, mixed and disabled behavior, and explicit RadioGroup naming. It does not verify native touch targets, screen-reader speech, mounted spatial behavior, or all contrast and motion states.
