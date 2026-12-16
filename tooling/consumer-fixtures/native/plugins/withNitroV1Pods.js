// Adds the SimdUTF pod that the patched NitroModules podspec depends on.
// margelo/simdutf-swift is SwiftPM-only, so the patch ships a CocoaPods spec
// for it (patches/react-native-nitro-modules+...patch). Taken from the
// Universal Spatial Starter's apps/mobile/plugins/withNitroV1Pods.js at
// 2de06946, without its Rive pod.
const { withDangerousMod } = require('expo/config-plugins');
const fs = require('node:fs');
const path = require('node:path');

const begin = '  # @generated begin nitro-v1-pods (plugins/withNitroV1Pods.js)';
const end = '  # @generated end nitro-v1-pods';
const lines = [
  `  nitro_modules_dir = File.dirname(\`node --print "require.resolve('react-native-nitro-modules/package.json')"\`.strip)`,
  `  pod 'SimdUTF', :podspec => File.join(nitro_modules_dir, 'apple/cocoapods/SimdUTF.podspec')`,
].join('\n');

module.exports = function withNitroV1Pods(config) {
  return withDangerousMod(config, ['ios', (cfg) => {
    const podfile = path.join(cfg.modRequest.platformProjectRoot, 'Podfile');
    let contents = fs.readFileSync(podfile, 'utf8');
    const start = contents.indexOf(begin);
    if (start !== -1) contents = contents.slice(0, start) + contents.slice(contents.indexOf(end, start) + end.length + 1);
    const anchor = contents.search(/^\s*use_react_native!\(/m);
    if (anchor === -1) throw new Error('withNitroV1Pods: could not find use_react_native! in the Podfile');
    fs.writeFileSync(podfile, contents.slice(0, anchor) + `${begin}\n${lines}\n${end}\n` + contents.slice(anchor));
    return cfg;
  }]);
};
