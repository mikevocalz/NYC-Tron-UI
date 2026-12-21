import {Platform} from "react-native";

/**
 * True on the Qt desktop hosts: QNX and Marathon. React Native's Platform.OS
 * type does not list them, so the comparison goes through a string. Reads
 * Platform.OS on every call. Internal; not a public subpath.
 */
export function isQtHost():boolean{
  const os=String(Platform.OS);
  return os==="qnx"||os==="marathon";
}
