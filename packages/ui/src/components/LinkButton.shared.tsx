/*
 * Contract adapted from Universal Spatial Starter packages/ui/LinkButton.tsx
 * (33ede201399ac3d54e78a3f4e39d8cca9489dc69, MIT).
 * Copyright (c) 2026 Michael Allen; Copyright (c) 2025 Gursel Cakar.
 * NYC-Tron composes its semantic Link with Button's variants and sizes; no
 * Starter preset or corner-cut face.
 */
import type {ComponentType} from "react";
import type {GestureResponderEvent} from "react-native";
import type {LinkProps,SemanticTextProps} from "./html/types.ts";
import {joinClasses} from "./styles.ts";
import type {ButtonSize,ButtonVariant} from "./Button.tsx";

/** Button's variants, plus `inline`: underlined link text for links inside copy. */
export type LinkButtonVariant=ButtonVariant|"inline";

export interface LinkButtonProps {
  title:string;
  /** Destination. On web it is a real `<a href>`, so middle-click, new tab and no-JavaScript navigation work. */
  href:string;
  /** @default "primary" */
  variant?:LinkButtonVariant;
  /** Same heights as Button: sm 40, md 44, lg 48 points. @default "md" */
  size?:ButtonSize;
  /** Web only. `noopener noreferrer` is added for `_blank`. */
  target?:"_blank"|"_self"|"_parent"|"_top";
  rel?:string;
  /**
   * Runs before navigation. On native it replaces navigation: app-router paths
   * need it, since only absolute `http(s):`, `mailto:` and `tel:` hrefs open
   * through `Linking`.
   */
  onPress?:(event:GestureResponderEvent)=>void;
  "aria-label"?:string;
  className?:string;
  labelClassName?:string;
  testID?:string;
}

const faces:Record<ButtonVariant,{root:string;label:string}>={
  primary:{root:"bg-primary border-border",label:"text-on-primary"},
  secondary:{root:"bg-surface-raised border-border",label:"text-text"},
  ghost:{root:"bg-transparent border-transparent hover:bg-surface-sunken",label:"text-text"},
  danger:{root:"bg-danger border-danger",label:"text-on-danger"},
};
const sizes:Record<ButtonSize,string>={
  sm:"min-h-10 px-3 py-2",
  md:"min-h-11 px-4 py-2.5",
  lg:"min-h-12 px-5 py-3",
};

/**
 * A link that looks like Button. Use it when the action navigates; Button
 * stays for actions that happen in place. The accessible role is link.
 */
export interface LinkButtonHosts { Link:ComponentType<LinkProps>; Text:ComponentType<SemanticTextProps> }

export function LinkButtonBody({
  Link,Text,title,href,variant="primary",size="md",target,rel,onPress,"aria-label":ariaLabel,className,labelClassName,testID,
}:LinkButtonProps&LinkButtonHosts){
  if(variant==="inline"){
    return <Link href={href} target={target} rel={rel} onPress={onPress} aria-label={ariaLabel} testID={testID}
      className={joinClasses("self-start rounded-control focus-visible:ring-2 focus-visible:ring-focus",className)}>
      <Text className={joinClasses("text-text underline",labelClassName)}>{title}</Text>
    </Link>;
  }
  const face=faces[variant];
  return (
    <Link href={href} target={target} rel={rel} onPress={onPress} aria-label={ariaLabel} testID={testID}
      className={joinClasses("flex-row items-center justify-center self-start rounded-control border no-underline focus-visible:ring-2 focus-visible:ring-focus active:opacity-80 motion-reduce:transition-none",
        sizes[size],face.root,className)}
      style={{display:"flex",minWidth:44,minHeight:size==="sm"?40:size==="lg"?48:44}}>
      <Text className={joinClasses("font-semibold",face.label,labelClassName)}>{title}</Text>
    </Link>
  );
}
