// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "CapgoCapacitorMuxPlayer",
    platforms: [.iOS(.v16)],
    products: [
        .library(
            name: "CapgoCapacitorMuxPlayer",
            targets: ["MuxPlayerPlugin"])
    ],
    dependencies: [
        .package(url: "https://github.com/ionic-team/capacitor.git", from: "9.0.0"),
        .package(url: "https://github.com/muxinc/mux-player-swift", from: "1.3.0"),
        .package(url: "https://github.com/muxinc/mux-stats-sdk-avplayer", exact: "4.10.0")
    ],
    targets: [
        .target(
            name: "MuxPlayerPlugin",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor"),
                .product(name: "MuxPlayerSwift", package: "mux-player-swift"),
                .product(name: "MUXSDKStats", package: "mux-stats-sdk-avplayer")
            ],
            path: "ios/Sources/MuxPlayerPlugin"),
        .testTarget(
            name: "MuxPlayerPluginTests",
            dependencies: ["MuxPlayerPlugin"],
            path: "ios/Tests/MuxPlayerPluginTests")
    ]
)
