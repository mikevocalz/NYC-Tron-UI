import{r as e}from"./bundle-D_NMaUGT.js";import"./iframe-D6P_w3EF.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-D0qeLnHJ.js";import"./index-DruHtO3B.js";import"./index-_esDfaWR.js";const c={id:"tron-ui-photo",title:"UI/Photo",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:n=>e("@nyc-tron/ui","Photo",n),parameters:{docs:{description:{component:"Photo is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { Photo } from "@nyc-tron/ui/components/content/Photo";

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
`,language:"tsx"}}}},t={},m=["Default"];t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:"{}",...t.parameters?.docs?.source}}};export{t as Default,m as __namedExportsOrder,c as default};
