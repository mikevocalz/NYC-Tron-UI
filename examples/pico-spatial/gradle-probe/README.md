# PICO resize dependency probe

Run `gradle --no-daemon reportProbe` here with Gradle 9.3.1 and Java 17.
It resolves the published 6.2.8 SDK and pins the Compose versions used in
the compatibility investigation. It does not download Android binaries,
assemble an APK, or request a PICO app ID.

The baseline keeps AndroidX UI. Adding the PICO platform SDK without
isolation resolves two copies of Compose UI. Substitution in the candidate
configuration keeps only the PICO copy without changing the baseline.
These assertions check an isolated dependency graph. The same approach
needs verification in the real Expo PICO OS 6 and legacy variants before
it is used in app or package configuration.
