const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');
const { withUniwindConfig } = require('uniwind/metro');
const { withStorybook } = require('@storybook/react-native/metro/withStorybook');

const config = getDefaultConfig(__dirname);
const root = path.resolve(__dirname, '../../..');
const components = path.join(root, 'packages/ui/src/components');
const stories = path.join(root, 'website/src/stories');
config.watchFolders.push(components, stories, path.join(root, 'packages/core/src/presets'));

const resolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, name, platform) => {
  if (name === '@nyc-tron/ui/components/Button') {
    return { type: 'sourceFile', filePath: path.join(components, 'Button.tsx') };
  }
  // Resolve React and native dependencies from this app, even in shared stories.
  if ([stories, components].some(dir => context.originModulePath.startsWith(dir + path.sep))
      && !name.startsWith('.') && !path.isAbsolute(name)) {
    context = { ...context, originModulePath: path.join(__dirname, 'index.js') };
  }
  return (resolve || context.resolveRequest)(context, name, platform);
};

module.exports = withStorybook(withUniwindConfig(config, {
  cssEntryFile: './global.css',
  dtsFile: './uniwind-types.d.ts',
}), { useJs: true });
