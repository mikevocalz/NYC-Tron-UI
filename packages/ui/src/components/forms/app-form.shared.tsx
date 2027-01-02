/*
 * Binding contract informed by Universal Spatial Starter
 * packages/ui/form.tsx and form-bindings.tsx (33ede201399ac3d54e78a3f4e39d8cca9489dc69, MIT).
 * Copyright (c) 2026 Michael Allen and 2025 Gursel Cakar.
 * NYC-Tron reuses its own field/error, form controls and host condition.
 */
import {createFormHook,createFormHookContexts,useStore} from "@tanstack/react-form";
import type {ComponentType} from "react";
import {Button,type ButtonProps} from "../Button.tsx";
import {TextField,type TextFieldProps} from "../TextField.tsx";
import {Select,type SelectProps} from "../Select.tsx";
import {Field} from "./Field.tsx";
import type {CheckboxProps} from "./Checkbox.types.ts";
import type {SwitchProps} from "./Switch.types.ts";
import type {TextareaProps} from "./Textarea.types.ts";
export const useFormStore:typeof useStore=useStore;
const contexts:ReturnType<typeof createFormHookContexts>=createFormHookContexts();
export const fieldContext:typeof contexts.fieldContext=contexts.fieldContext;
export const formContext:typeof contexts.formContext=contexts.formContext;
export const useFieldContext:typeof contexts.useFieldContext=contexts.useFieldContext;
export const useFormContext:typeof contexts.useFormContext=contexts.useFormContext;

function humanError(values:readonly unknown[]):string|undefined {
  for(const value of values){
    if(typeof value==="string"&&value)return value;
    if(value&&typeof value==="object"&&"message" in value&&typeof value.message==="string"&&value.message)return value.message;
  }
  return undefined;
}

function useBoundField<T extends string|boolean>(kind:"string"|"boolean"){
  const field=useFieldContext<T>();
  const value=useStore(field.store,state=>state.value);
  const error=useStore(field.store,state=>state.meta.isTouched?humanError(state.meta.errors):undefined);
  if(typeof value!==kind)throw new TypeError("Tron form field must be initialized to "+kind);
  return {field,value,error};
}

export type BoundTextFieldProps=Omit<TextFieldProps,"value"|"defaultValue"|"onChangeText"|"onChange"|"onBlur"|"error"|"errorText">;
export type BoundTextareaProps=Omit<TextareaProps,"value"|"defaultValue"|"onChangeText"|"onChange"|"onBlur">&{
  label:string;
  id?:string;
  description?:string;
  required?:boolean;
};
export type BoundCheckboxProps=Omit<CheckboxProps,"checked"|"onCheckedChange"|"error">;
export type BoundSwitchProps=Omit<SwitchProps,"value"|"onValueChange">&{label:string};
type WithoutBinding<P>=P extends unknown?Omit<P,"value"|"onValueChange"|"error"|"errorText">:never;
export type BoundSelectProps=WithoutBinding<SelectProps>;
export type BoundSubmitButtonProps=Omit<ButtonProps,"loading"|"onPress">;

function BoundTextField(props:BoundTextFieldProps){
  const {field,value,error}=useBoundField<string>("string");
  return <TextField {...props} value={value} onChangeText={field.handleChange} onBlur={field.handleBlur} error={error}/>;
}
function BoundSelect(props:BoundSelectProps){
  const {field,value,error}=useBoundField<string>("string");
  return <Select {...props} value={value} onValueChange={next=>{field.handleChange(next);field.handleBlur();}} error={error}/>;
}
function BoundSubmitButton({disabled=false,...props}:BoundSubmitButtonProps){
  const form=useFormContext();
  const canSubmit=useStore(form.store,state=>state.canSubmit);
  const isSubmitting=useStore(form.store,state=>state.isSubmitting);
  return <Button {...props} disabled={disabled||!canSubmit||isSubmitting} loading={isSubmitting}
    onPress={()=>{void form.handleSubmit();}}/>;
}

export interface AppFormHosts {
  Checkbox:ComponentType<CheckboxProps>;
  Switch:ComponentType<SwitchProps>;
  Textarea:ComponentType<TextareaProps>;
}
export type TronFieldComponents={
  TextField:typeof BoundTextField;Select:typeof BoundSelect;
  Checkbox:ComponentType<BoundCheckboxProps>;Switch:ComponentType<BoundSwitchProps>;
  Textarea:ComponentType<BoundTextareaProps>;
};
export type TronFormComponents={SubmitButton:typeof BoundSubmitButton};
export type TronFormHooks=ReturnType<typeof createFormHook<TronFieldComponents,TronFormComponents>>;

export function createTronFormHooks({Checkbox,Switch,Textarea}:AppFormHosts):TronFormHooks{
  function BoundCheckbox(props:BoundCheckboxProps){
    const {field,value,error}=useBoundField<boolean>("boolean");
    return <Checkbox {...props} checked={value} error={error} onCheckedChange={next=>{field.handleChange(next);field.handleBlur();}}/>;
  }
  function BoundSwitch({label,accessibilityLabel,...props}:BoundSwitchProps){
    const {field,value,error}=useBoundField<boolean>("boolean");
    return <Field label={label} error={error}>{({controlProps})=><Switch
      {...props} {...controlProps} accessibilityLabel={accessibilityLabel??label}
      value={value} onValueChange={next=>{field.handleChange(next);field.handleBlur();}}/>}</Field>;
  }
  function BoundTextarea({label,id,description,required,disabled,ref,...props}:BoundTextareaProps){
    const {field,value,error}=useBoundField<string>("string");
    return <Field label={label} id={id} description={description} required={required} disabled={disabled} error={error}>
      <Textarea {...props} ref={ref} value={value} onChangeText={field.handleChange} onBlur={field.handleBlur}/>
    </Field>;
  }
  return createFormHook<TronFieldComponents,TronFormComponents>({fieldContext,formContext,fieldComponents:{
    TextField:BoundTextField,Select:BoundSelect,Checkbox:BoundCheckbox,Switch:BoundSwitch,Textarea:BoundTextarea,
  },formComponents:{SubmitButton:BoundSubmitButton}});
}
