import React from 'react';
import { DocumentContainer } from '../../packages/ui/src/components/html/Document.web';
import '../generated/story-theme.css';

// Percentage widths and measured panes need a definite containing block.
const fluidStories = new Set([
  'tron-ui-image', 'tron-ui-photo', 'tron-ui-loadingskeleton', 'tron-ui-treegrid', 'tron-ui-datatable',
  'tron-ui-adaptivedock', 'tron-ui-panesplitter', 'tron-panes-adaptivepanehost',
  'tron-panes-adaptivesplitview', 'tron-panes-splitview', 'tron-panes-safeareafoldablelayout',
  'tron-reserved-regions-reservedregionsoverride',
]);

const viewport = (name:string,width:number,height:number) => ({
  name, styles:{width:width+'px',height:height+'px'}, type:width<600?'mobile':'tablet',
});
export default {
  globalTypes: {
    theme:{description:'Color scheme',toolbar:{icon:'paintbrush',items:['light','dark'],dynamicTitle:true}},
    preset:{description:'Preview preset',toolbar:{icon:'contrast',items:['classic','neon'],dynamicTitle:true}},
    motion:{description:'Motion',toolbar:{icon:'play',items:['system','reduced'],dynamicTitle:true}},
  },
  initialGlobals:{theme:'light',preset:'classic',motion:'system'},
  parameters:{
    layout:'fullscreen', controls:{expanded:true},
    options:{storySort:{order:['NeonBlade',['Index'],'UI',['Button']]}},
    viewport:{options:{
      phone:viewport('Phone',390,844), tablet:viewport('Portrait tablet',820,1180),
      landscape:viewport('Landscape tablet',1180,820),
    }},
  },
  decorators:[(Story, context)=>{
    const {theme,preset,motion}=context.globals;
    const {inset=24}=context.args;
    return <DocumentContainer data-theme={theme} data-preset={preset} data-motion={motion} className="tron-stage" style={{padding:inset}}>
      <DocumentContainer className={fluidStories.has(context.id.split('--')[0])?'tron-sample tron-fluid':'tron-sample'}><Story/></DocumentContainer>
    </DocumentContainer>
  }]
};
