import{r as o}from"./bundle-D_NMaUGT.js";import"./iframe-D6P_w3EF.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-D0qeLnHJ.js";import"./index-DruHtO3B.js";import"./index-_esDfaWR.js";const m={id:"tron-ui-fileimportexportsheet",title:"UI/FileImportExportSheet",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:t=>o("@nyc-tron/ui","FileImportExportSheet",t),parameters:{docs:{description:{component:"FileImportExportSheet is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import * as React from "react";
import { Text } from "react-native";
import { FileImportExportSheet as Component } from "@nyc-tron/ui/components/files/FileImportExportSheet";

// Minimal controlled data. Connect callbacks to your app's Zustand store.
const props = {
    "destinations": [],
    "formats": [],
    "mode": "import",
    "onClose": () => {},
    "onExport": () => {},
    "onSettingsChange": () => {},
    "settings": { "formatId": "example", "metadata": {}, "destination": "share", "filename": "Example" },
    "status": { "kind": "idle" },
    "visible": false,
} satisfies React.ComponentProps<typeof Component>;

export default function Example() {
  return <Component {...props} />;
}
`,language:"tsx"}}}},e={},c=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,c as __namedExportsOrder,m as default};
