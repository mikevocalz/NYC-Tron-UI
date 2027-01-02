# Deterministic spatial stream fixture

Use synthetic assets from an app-owned catalog for acceptance. No network
asset or credentials are embedded. Feed each line separately, then signal
successful completion. Start with an empty response and `isStreaming=true`.
Hold the same turn ID and scene component across every chunk.

```text
root = Root([profile, diagnostics, explorer])
profile = SpatialPanel("profile", "Character profile", "world", 1.2, 0.8, 2, [portrait, gallery, bio, pin])
portrait = Image("portrait", "hero-portrait", "Character portrait")
gallery = ImageGallery("gallery", ["hero-front","hero-side"], "Alternate views")
bio = Text("bio", "A profile retrieved from the host catalog.")
pin = SpatialAction("pin", "Keep this open", "pin-profile", "profile", "pin")
diagnostics = SpatialPanel("diagnostics", "Diagnostics", "head", 1.2, 0.8, 2, [charge, status, history])
charge = Metric("charge", "Charge", "88%")
status = Badge("status", "Ready", "success")
history = Chart("history", "Power", [20,40,60,88], ["A","B","C","D"])
explorer = SpatialPanel("explorer", "Explore", "world", 1.4, 1, 2, [model, clip, map, volume])
model = Model3D("model", "sample-model", "Interactive object")
clip = Video("clip", "sample-video", "Recorded overview")
map = Map("map", "sample-map", "Map of the scene")
volume = Volume("volume", "sample-volume", "Volumetric asset")
```

Resolve the listed IDs with actual host-owned test assets. Initially return
null for the head anchor; make it available only when real tracking permits.
The image should appear once its statement resolves. The pin button stays
disabled until the complete program validates and the host allows the exact
tuple. Video must start paused. Missing or wrong-kind assets produce a
noninteractive placeholder. Check layouts at both minimum and maximum panel
dimensions, selected-page continuity, close while streaming, transport
cancellation, retained turns, and cross-turn gaze-selected follow-up.
