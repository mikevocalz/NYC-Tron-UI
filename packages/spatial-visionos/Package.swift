// swift-tools-version: 6.2
import PackageDescription

// Expo injects ExpoModulesCore and its Modules 2 macro plugin into this
// target. ios/Spatial alone imports only SwiftUI, ARKit and UIKit.
let package = Package(
  name: "nyc-tron-spatial-visionos",
  platforms: [.iOS("16.4"), .visionOS("1.0")],
  products: [.library(name: "NYCTronSpatialVisionOS", targets: ["NYCTronSpatialVisionOS"])],
  dependencies: [],
  targets: [.target(name: "NYCTronSpatialVisionOS", dependencies: [], path: "ios",
    exclude: ["NYCTronSpatialVisionOS.podspec"])]
)
