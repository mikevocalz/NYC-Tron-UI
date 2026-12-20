/*
 * Adapted from Universal Spatial Starter packages/ui/Timestamp.tsx
 * (33ede201399ac3d54e78a3f4e39d8cca9489dc69, MIT).
 * Copyright (c) 2026 Michael Allen; Copyright (c) 2025 Gursel Cakar.
 * NYC-Tron takes the reference time from the app so output is deterministic,
 * and renders RN Text, which React Native Web turns into a span.
 */
import {Text} from "react-native";
import {joinClasses} from "../styles.ts";
import {timestampText,type TimestampFormat,type TimestampDateStyle} from "./timestamp-model.ts";

export interface TimestampProps {
  /** The instant, as a Date or epoch milliseconds. */
  at:Date|number;
  /** @default "absolute" */
  format?:TimestampFormat;
  /** Reference time for relative output. The app passes its clock so the text is stable between renders. @default Date.now() */
  now?:Date|number;
  /** IANA zone for absolute output. Defaults to the device's. Without Intl, explicit zones display in labeled UTC. */
  timeZone?:string;
  /** @default "medium" */
  dateStyle?:TimestampDateStyle;
  /** BCP 47 locale. Defaults to the runtime's. */
  locale?:string;
  className?:string;
  testID?:string;
}

/**
 * A point in time as absolute text ("Dec 3, 2026, 9:30 AM"), relative text
 * ("2 hours ago") or both. Relative output carries the absolute time in its
 * accessible name.
 */
export function Timestamp({at,format="absolute",now,timeZone,dateStyle="medium",locale,className,testID}:TimestampProps){
  const {text,label}=timestampText({at,format,now:now??Date.now(),timeZone,dateStyle,locale});
  return <Text testID={testID} accessibilityLabel={label} aria-label={label}
    {...{className:joinClasses("text-sm text-text-muted",className)}}>{text}</Text>;
}
