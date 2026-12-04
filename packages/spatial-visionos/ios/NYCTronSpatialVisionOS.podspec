# One pod for iOS and visionOS. Everything visionOS-only sits behind
# `#if os(visionOS)` in ios/Spatial; on iOS the module answers
# not-this-platform. visionOS 1.0 is the lowest SDK the Swift sources need
# (SwiftUI immersive spaces, ARKit data providers, openWindow(id:value:)).
# ExpoModulesCore 58.1.0 itself declares no visionOS platform; see
# docs/v2/spatial-visionos.md.
require 'json'
package = JSON.parse(File.read(File.join(__dir__, '..', 'package.json')))
Pod::Spec.new do |s|
  s.name           = 'NYCTronSpatialVisionOS'
  s.version        = package['version']
  s.summary        = package['description']
  s.description    = package['description']
  s.license        = 'MIT'
  s.author         = 'NYC-Tron UI contributors'
  s.homepage       = 'https://github.com/mikevocalz/NYC-Tron-UI'
  s.source         = { git: 'https://github.com/mikevocalz/NYC-Tron-UI.git' }
  s.platforms      = { ios: '16.4', visionos: '1.0' }
  s.swift_version  = '6.0'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.{swift,h,m}'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
