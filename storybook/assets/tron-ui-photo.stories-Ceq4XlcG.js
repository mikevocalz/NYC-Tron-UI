import{r as e}from"./bundle-OzSwGCDK.js";import"./iframe-CJeYm_0G.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-CHpsVOLN.js";import"./index-DY2ccbor.js";import"./index-CGRO3eJy.js";const c={id:"tron-ui-photo",title:"UI/Photo",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:t=>e("@nyc-tron/ui","Photo",t),parameters:{docs:{description:{component:"Photo is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`// Install solito@5 with expo-image@59 on native or next@16.5.3 on web.
import { Photo } from "@nyc-tron/ui/components/content/Photo";

const skyline = "https://mikevocalz.github.io/NYC-Tron-UI/skyline.png";

export default function Example() {
  return (
    <Photo
      image={{ src: skyline }}
      alt="The evening sun behind the Manhattan skyline"
      aspectRatio={2.1}
      style={{ width: "100%", maxWidth: 640, alignSelf: "center" }}
    />
  );
}
`,language:"tsx"}}}},n={},m=["Default"];n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:"{}",...n.parameters?.docs?.source}}};export{n as Default,m as __namedExportsOrder,c as default};
