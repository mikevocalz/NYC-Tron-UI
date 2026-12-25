import { resolve } from 'node:path';
import type { StorybookConfig } from '@storybook/react-vite';
const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  staticDirs:[{from:'../captures',to:'/captures'}],
  stories: ['../generated/stories/*.stories.js','../src/stories/Button.stories.tsx'],
  addons: ['@storybook/addon-docs'],
  core: { disableTelemetry:true },
  typescript: { reactDocgen:false },
  async viteFinal(config) {
    const {mergeConfig}=await import('vite');
    return mergeConfig(config,{
      base:'./',
      resolve:{
        dedupe:['react','react-dom','react-native-web'],
        alias:[
          {find:/^@nyc-tron\/ui\/components\/Button$/,replacement:resolve('../packages/ui/src/components/Button.tsx')},
          {find:/^react-native$/,replacement:resolve('src/native.web.tsx')}
        ]
      },
      build:{chunkSizeWarningLimit:2500}
    });
  },
  storySorts:[{order:['NeonBlade',['Index'],'UI',['Button']]}]
};
export default config;
