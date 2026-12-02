# PICO Android packaging probe

Use Java 17, Gradle 9.4.1, and Android platform and build tools 36. Set
`ANDROID_HOME` to that SDK, then run from this directory:

```sh
gradle --no-daemon assembleLegacyDebug assembleSwanDebug
python3 verify-apk-contents.py
```

The Swan build compiles a direct call to PICO SDK 6.2.8. Only the Swan
configurations substitute the overlapping Compose modules. The Android
Gradle plugin checks both variants for duplicate classes. The APK inspection
checks that both retain Compose UI and only Swan contains the resize classes.

This small app is not an Expo/Viro build. It does not invoke the resize
method, request credentials, install on a device, or prove headset behavior.
