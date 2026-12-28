# Platform support

Separate component stability from evidence for a runtime, platform and interaction.

## Platform verification

Tier 1: iOS simulator, Android emulator and web. Every public component API follows semantic versioning. Each import still needs passing release checks on all three platforms before publication.

Tier 2: publish the measured component lists for Spark macOS and React Native Windows. Their host versions remain isolated and below UI’s React Native peer floor. Use the documented scoped override and only the lane’s support list.

Tier 3: visionOS, Quest, PICO, Android XR and physical-hardware scenarios are not verified. 2.0.0 adds five spatial provider packages; their device runtime is not measured. This also covers pen/palm, fold postures, screen-reader speech and multi-display.

## Read a platform badge

Supported means a recorded measurement exists for that named import in the cited lane. Struck means the lane measurement failed it. Not verified means there is insufficient evidence. None of these badges changes a component’s stability label.

The desktop measurements keep their rc.1 archive, date and dependency graph. They are not fresh 2.0.0 evidence. Native compilation, source tests, web rendering and screen-reader speech are separate claims.

- [Exact runtime lanes and desktop support lists](../SUPPORT.md)
- [Spatial providers](../v2/spatial-platforms.md)
