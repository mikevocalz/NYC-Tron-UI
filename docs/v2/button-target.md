# Button targets and unstyled presentation

A dense toolbar may need compact artwork without a compact hit target. A branded action may also need to replace the stock layout and typography. DVNT reported that a target below 44 threw and that its unstyled buttons still picked up Tron defaults. Both cases now keep the same Button API.

## Usage

`targetSize` is a minimum in logical points (CSS pixels on web). Finite requests below 44 resolve to 44. Nonfinite requests use the default. The Pressable itself has the minimum, so its target does not depend on touch slop outside the control. Numeric minimums on the root style can enlarge it.

On web, CSS lengths, percentages, and math expressions on `minWidth` or `minHeight` are combined with the point floor. Intrinsic sizes such as `max-content` cannot be combined, so they remain caller-owned unless `targetSize` is supplied. On native, Yoga cannot combine a percentage and a point minimum on the same axis. An explicit `targetSize` takes precedence there. Without it Button honors a caller's percentage minimum, so the caller must allow enough space for the target. To combine a responsive requested width with a guaranteed floor on native, use `style={{ width: '80%' }}` with `targetSize={44}`.

```tsx
<Button title="Apply crop" size="sm" targetSize={44} onPress={applyCrop} />

<Button
  title="Save changes"
  unstyled
  loading={saving}
  icon={saving ? <ActivityIndicator /> : undefined}
  className="flex-row items-center gap-2 rounded-control bg-primary px-4 focus-visible:ring-2 focus-visible:ring-focus"
  labelClassName="font-semibold text-on-primary"
  onPress={save}
/>
```

Use `unstyled` to remove Tron's background, border, padding, child alignment, text recipe, opacity changes and built-in spinner. In this mode the app supplies visible focus, pressed, disabled and busy cues. Button still sets the accessible name and busy/disabled states, blocks activation while disabled or busy, and keeps its layout target. The stock recipe keeps its existing focus ring and spinner. Root className, style, testID and ref all address the same Pressable. Use labelClassName and iconClassName for those slots.

## Design references and handoff

- Apple’s [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons) separates the visible control from the required hit region. Keep a 44-point interaction floor independent of graphics.
- [Material Web text buttons](https://material-web.dev/components/button/) show how a low-emphasis action can retain a control role. Keep the actionable element when a consumer removes the recipe.
- [React Aria Button](https://react-spectrum.adobe.com/react-aria/Button.html) exposes keyboard focus and pending as distinct states. Keep the Pressable state and let the caller replace how it looks.

Button uses one Pressable, a title label, an optional icon wrapper and an optional stock loading indicator. The stock small and medium sizes have a 44-point layout floor. Large has a 48-point floor unless an explicit target is supplied. There is no breakpoint or new animation. Smaller target requests cannot shrink the layout floor. The stock recipe still draws from existing tokens. Its `min-h-10` rule and 2-point slop are removed because neither guarantees an actual 44-point layout box. The final 44/48-point constraints are accessibility and size floors, not theme colors.

Button keeps the caller's explicit accessibility label or falls back to the title. The unstyled example keeps the title visible during saving and uses busy state to expose the operation. It does not silently rely on an unlabeled spinner. Callers need to preserve a visible focus style when replacing the recipe.

## Adapter boundary

This change keeps the RN Pressable contract intact. In installed Expo UI 58.0.28, `src/universal/Button/types.ts` exposes label, children, variant, style and onPress alongside universal lifecycle props. The iOS and Android adapters in that directory map those to SwiftUI Button and Compose Button variants. They do not expose the RN Pressable ref or full accessibility and interaction prop contract. Swapping hosts would change what stable Button callers receive and is outside this fix.

## Browser checks

The Chromium fixture checks real 44-point bounds, percentage sizing in wide and narrow containers, pointer activation at the edge, a larger caller-supplied minimum, keyboard focus, Enter and Space, and disabled/busy semantics without a stock appearance. The unstyled example retained the app's focus ring and slot classes. Stock resting text measured the following ratios against the fixture's rendered backgrounds.

| Variant | Light | Dark |
| --- | ---: | ---: |
| Primary | 5.81:1 | 7.46:1 |
| Secondary | 17.79:1 | 13.83:1 |
| Ghost | 16.01:1 | 15.31:1 |
| Danger | 6.57:1 | 8.11:1 |

These measurements cover the fixture's tokens. They do not certify custom colors, forced-color mode, transient states, native touch or screen-reader speech.
