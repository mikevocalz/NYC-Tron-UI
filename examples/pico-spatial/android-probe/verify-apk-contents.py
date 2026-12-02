from pathlib import Path
from zipfile import ZipFile

OUTPUT = Path(__file__).parent / "build/outputs/apk"
RESIZE = (
    b"Ldev/tron/pico/ResizeSignatureProbe;",
    b"Lcom/pico/spatial/ui/platform/resize/SpatialContainerUtils;",
)
COMPOSE = b"Landroidx/compose/ui/platform/ComposeView;"

for lane, expect_resize in (("legacy", False), ("swan", True)):
    apks = list((OUTPUT / lane / "debug").glob("*.apk"))
    if len(apks) != 1:
        raise SystemExit(f"Expected one {lane} debug APK, found {len(apks)}")
    with ZipFile(apks[0]) as apk:
        dex = [
            apk.read(name) for name in apk.namelist()
            if name.startswith("classes") and name.endswith(".dex")
        ]
    if not any(COMPOSE in file for file in dex):
        raise SystemExit(f"{lane}: ComposeView missing")
    if any(any(item in file for file in dex) != expect_resize for item in RESIZE):
        raise SystemExit(f"{lane}: wrong resize dependency in APK")
    print(f"{lane}: ComposeView present; PICO resize present={expect_resize}")
