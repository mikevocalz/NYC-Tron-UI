import {Checkbox} from "./Checkbox.native.tsx";
import {Switch} from "./Switch.native.tsx";
import {Textarea} from "./Textarea.native.tsx";
import {createTronFormHooks,type TronFormHooks} from "./app-form.shared.tsx";
export {fieldContext,formContext,useFieldContext,useFormContext,useFormStore} from "./app-form.shared.tsx";
export type {
  BoundCheckboxProps,BoundSelectProps,BoundSubmitButtonProps,BoundSwitchProps,BoundTextareaProps,BoundTextFieldProps,
} from "./app-form.shared.tsx";

const hooks=createTronFormHooks({Checkbox,Switch,Textarea});
export const useAppForm:TronFormHooks["useAppForm"]=hooks.useAppForm;
export const withForm:TronFormHooks["withForm"]=hooks.withForm;
