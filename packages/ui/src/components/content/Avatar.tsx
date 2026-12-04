/*
 * Plain avatar pattern adapted from Universal Spatial Starter packages/ui/Avatar
 * and surface-look.ts (33ede201399ac3d54e78a3f4e39d8cca9489dc69, MIT).
 * Copyright (c) 2026 Michael Allen; Copyright (c) 2025 Gursel Cakar.
 * NYC-Tron uses its own semantic styling and falls back on failed image loads.
 */
import { useState } from "react";
import { Image, Text, View } from "react-native";
import { joinClasses } from "../styles.ts";

const sizes = {
  sm: { box: "h-8 w-8", initials: "text-xs" },
  md: { box: "h-11 w-11", initials: "text-sm" },
  lg: { box: "h-16 w-16", initials: "text-lg" },
  xl: { box: "h-24 w-24", initials: "text-2xl" },
};

export interface AvatarProps {
  name: string;
  imageUri?: string;
  size?: keyof typeof sizes;
  /** Overrides generated initials; localize or provide a fallback for mononyms as needed. */
  initials?: string;
  /** When an adjacent visible name already identifies the person, hide this avatar from assistive tech. */
  decorative?: boolean;
  rounded?: boolean;
  className?: string;
  testID?: string;
}

function initialsOf(name: string): string {
  return name.trim().split(/\s+/u).filter(Boolean).slice(0, 2).map(word => Array.from(word)[0]?.toUpperCase() ?? "").join("");
}

function Face({ uri, initials, className }: { uri?: string; initials: string; className: string }) {
  const [failed, setFailed] = useState(false);
  return uri && !failed
    ? <Image source={{uri}} onError={()=>setFailed(true)} resizeMode="cover" accessible={false} aria-hidden importantForAccessibility="no" style={{width:"100%",height:"100%"}} />
    : <Text accessible={false} aria-hidden importantForAccessibility="no" {...{className:joinClasses("font-semibold text-text",className)}}>{initials}</Text>;
}

/** A named image with a text fallback, or decoration next to a separate visible name. */
export function Avatar({name,imageUri,size="md",initials,decorative=false,rounded=true,className,testID}: AvatarProps) {
  const style=sizes[size];
  const hidden=decorative||!name.trim();
  return <View
    accessible={!hidden}
    accessibilityRole={hidden?undefined:"image"}
    accessibilityLabel={hidden?undefined:name}
    accessibilityElementsHidden={hidden}
    aria-hidden={hidden||undefined}
    importantForAccessibility={hidden?"no-hide-descendants":undefined}
    testID={testID}
    {...{className:joinClasses("shrink-0 items-center justify-center overflow-hidden bg-surface-sunken",rounded?"rounded-full":"rounded-control",style.box,className)}}
  >
    <Face key={imageUri} uri={imageUri} initials={initials??(initialsOf(name)||"?")} className={style.initials} />
  </View>;
}
