import{r as n}from"./bundle-D_NMaUGT.js";import"./iframe-D6P_w3EF.js";import"./preload-helper-PPVm8Dsz.js";import"./jsx-runtime-D0qeLnHJ.js";import"./index-DruHtO3B.js";import"./index-_esDfaWR.js";const i={id:"tron-ui-currencyinput",title:"UI/CurrencyInput",args:{inset:24},argTypes:{inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},render:r=>n("@nyc-tron/ui","CurrencyInput",r),parameters:{docs:{description:{component:"CurrencyInput is a general component exported by @nyc-tron/ui. Its public contract is shown below; the consuming app owns its appearance and state."},source:{code:`import { useMemo } from "react";
import { createStore, useStore } from "zustand";
import { CurrencyInput, decimalCurrencyCodec } from "@nyc-tron/ui/components/forms/CurrencyInput";

export default function Example() {
  const store = useMemo(() => createStore<string | null>(() => "1250"), []);
  const value = useStore(store);
  const setValue = (next: string | null) => store.setState(next, true);

  return (
    <CurrencyInput id="price" label="Price (USD)"
      codec={decimalCurrencyCodec({ fractionDigits: 2 })}
      invalidAmountText="Enter an amount with up to two decimal places."
      value={value} onValueChange={setValue} />
  );
}`,language:"tsx"}}}},e={},p=["Default"];e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source}}};export{e as Default,p as __namedExportsOrder,i as default};
