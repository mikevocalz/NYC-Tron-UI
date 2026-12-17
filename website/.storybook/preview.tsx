import React from 'react';
import '../generated/story-theme.css';
export default {
  globalTypes: {
    theme:{description:'Component theme',toolbar:{icon:'paintbrush',items:['light','dark'],dynamicTitle:true}}
  },
  initialGlobals:{theme:'light'},
  parameters:{layout:'fullscreen',controls:{expanded:true},options:{storySort:{order:['UI',['Button']]}}},
  decorators:[(Story, context)=>{
    const {theme}=context.globals;
    const {inset=24}=context.args;
    return <div data-theme={theme} className="tron-stage" style={{padding:inset}}>
      <div className="tron-sample"><Story/></div>
    </div>
  }]
};
