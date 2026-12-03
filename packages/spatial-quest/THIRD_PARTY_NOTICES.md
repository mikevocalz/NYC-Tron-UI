# Third-party notices

`@nyc-tron/spatial-quest` is MIT-licensed (see `LICENSE`). Its source is
original to NYC-Tron UI. The Android module resolves these Maven artifacts at
build time; none of their files are copied into this package.

| Artifact | Use | License |
| --- | --- | --- |
| `org.khronos.openxr:openxr_loader_for_android:1.1.65` | OpenXR loader and headers (Prefab) for the runtime probe | Apache-2.0 (POM); headers `Apache-2.0 OR MIT` |
| `com.meta.metavrx.util:util:1.0.0` | `HorizonOsDetector.isOnHorizonOs` | Meta Platform Technologies SDK License Agreement |
| `com.meta.metavr:metavr-os-jsdk:207` | `compileOnly` API stubs for the Meta VR OS version; not packaged | Meta Platform Technologies SDK License Agreement |

The loader and the utility library ship inside an app that uses this package,
so that app's notices must include them. The Meta SDK license is at
https://developers.meta.com/horizon/licenses/oculussdk/.
