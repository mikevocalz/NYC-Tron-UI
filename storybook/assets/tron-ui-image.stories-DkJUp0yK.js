import{r as t}from"./bundle-OzSwGCDK.js";import"./iframe-CJeYm_0G.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-CHpsVOLN.js";import"./index-DY2ccbor.js";import"./index-CGRO3eJy.js";const p={id:"tron-ui-image",title:"UI/Image",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:n=>t("@nyc-tron/ui","Image",n),parameters:{docs:{description:{component:"Image is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`// Install solito@5 with expo-image@59 on native or next@16.5.3 on web.
import { Image } from "@nyc-tron/ui/components/content/Image";

const skyline = "https://mikevocalz.github.io/NYC-Tron-UI/skyline.png";

export default function Example() {
  return (
    <Image
      source={skyline}
      alt="The evening sun behind the Manhattan skyline"
      aspectRatio={2.1}
      style={{ width: "100%", maxWidth: 640, alignSelf: "center" }}
    />
  );
}
`,language:"tsx"}}}},e={},c=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,c as __namedExportsOrder,p as default};
