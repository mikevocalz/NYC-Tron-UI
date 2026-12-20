import 'react-native-gesture-handler';
import './global.css';
import { registerRootComponent } from 'expo';
import { view } from './.rnstorybook/storybook.requires';

registerRootComponent(view.getStorybookUI({}));
