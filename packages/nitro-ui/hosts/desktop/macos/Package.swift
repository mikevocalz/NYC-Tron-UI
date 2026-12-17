// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "TronDesktop",
    platforms: [.macOS(.v13)],
    products: [.library(name: "TronDesktop", targets: ["TronDesktop"])],
    targets: [
        .target(name: "TronDesktop"),
        .testTarget(name: "TronDesktopTests", dependencies: ["TronDesktop"])
    ]
)
