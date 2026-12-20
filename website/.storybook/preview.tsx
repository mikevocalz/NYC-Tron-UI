import React from 'react';
import { DocumentContainer } from '../../packages/ui/src/components/html/Document.web';
import '../generated/story-theme.css';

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
      <DocumentContainer className="tron-sample"><Story/></DocumentContainer>
    </DocumentContainer>
  }]
};
