# Physical device checks

Select **Tron physical device checks** in Actions on main and choose one target.
Each dispatch builds the current Expo 59 kitchen sink against fresh Core and UI packs.
It uploads that build to BrowserStack App Automate and opens two billable sessions,
one per import mode. No pull request or scheduled event triggers this workflow.

Set `BROWSERSTACK_USERNAME` and `BROWSERSTACK_ACCESS_KEY` in the
`device-cloud` GitHub environment. Restrict the environment to main.
The iOS job uses an ad hoc signed device package and requires provider re-signing.
The foldable job needs [posture automation](https://www.browserstack.com/docs/app-automate/appium/test-on-foldable-devices)
enabled on the account. It checks that the viewport expands and contracts and the
button count survives. The other targets are iPhone, iPad, Pixel and Galaxy Tab.

The tests exercise Button presses, disabled and loading states, three Card
surfaces, TextField editing, NavigationRail selection and NavigationShell draft
retention across edge and RTL changes. Card receives render evidence only.
The result artifact is emitted after both sessions pass. Use the session IDs in
the run log to locate recordings. Screen reader speech, half-fold postures,
performance and the remaining exports still require separate verification.

Run `node --test tooling/device-cloud/*.test.mjs` locally to check reporting
with a simulated driver. These tests do not contact BrowserStack.
