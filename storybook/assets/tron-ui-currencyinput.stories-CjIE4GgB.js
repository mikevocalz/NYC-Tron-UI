import{r}from"./bundle-x1l4uLOL.js";import"./iframe-DXKKWCVT.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-DVZh90f6.js";import"./index-CercJiL_.js";import"./index-CjB13f3z.js";const s={id:"tron-ui-currencyinput",title:"UI/CurrencyInput",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:n=>r("@nyc-tron/ui","CurrencyInput",n),parameters:{docs:{description:{component:"CurrencyInput is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { useReducer } from "react";
import { CurrencyInput, decimalCurrencyCodec } from "@nyc-tron/ui/components/forms/CurrencyInput";

export default function Example() {
  const [value, setValue] = useReducer(
    (_: string | null, next: string | null) => next,
    "1250"
  );

  return (
    <CurrencyInput id="price" label="Price (USD)"
      codec={decimalCurrencyCodec({ fractionDigits: 2 })}
      invalidAmountText="Enter an amount with up to two decimal places."
      value={value} onValueChange={setValue} />
  );
}`,language:"tsx"}}}},e={},p=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,p as __namedExportsOrder,s as default};
