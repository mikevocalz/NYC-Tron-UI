import {layout} from "./Layout";
import {Native} from "./Native";
import React from 'react';
import {Fixture} from '../Fixtures';
import {samples} from '../samples.mjs';
import * as basicModule from './Basics';
import * as shellModule from './Shell';

const registry = {...layout,...basicModule.basics,...shellModule.shell};
export function renderExample(pkg:string,name:string,args:Record<string,unknown>){
  if(["expo-controls","macos-appkit","windows-fluent-fabric","native-charts","native-controls"].includes(pkg.split("/")[1]))return <Native pkg={pkg} name={name}/>;
  if(pkg==='@nyc-tron/ui' && Object.hasOwn(samples,name)) return <Fixture name={name}/>;
  const Component = registry[name];
  if(!Component) throw Error('Missing fixture '+pkg+'/'+name);
  return <Component {...args}/>;
}

export {Gallery} from './Gallery';
