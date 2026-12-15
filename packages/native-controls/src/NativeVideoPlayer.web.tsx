import * as ReactNative from "react-native";
import { useEffect, useLayoutEffect, useRef, type ReactElement } from "react";
import type { NativeVideoPlayerProps, NativeVideoStatus } from "./NativeVideoPlayer.types.ts";
import { assertVideoRequest } from "./NativeVideoPlayer.types.ts";
export type { NativeVideoPlayerProps, NativeVideoStatus } from "./NativeVideoPlayer.types.ts";

type Factory = (tag: string, props: object) => ReactElement;
const createElement = (ReactNative as unknown as { unstable_createElement?: Factory }).unstable_createElement;
type Media = {
  paused: boolean; muted: boolean; volume: number; playbackRate: number; currentTime: number; duration: number;
  error: { message?: string } | null; play(): Promise<void>; pause(): void;
};
const micros = (seconds: number) => Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds * 1e6) : 0;

/**
 * Browser build: the browser's media element with the same request props and
 * status callback as the AVPlayer and Media3 adapters. Playback intent stays
 * with the app: `paused`, `seekToken` and `seekTimeUs` drive the element; no
 * built-in controls are drawn. Browsers play only `http(s)` sources; a
 * `file://` or `content://` URI reports an `error` status.
 */
export function NativeVideoPlayer({ width, height, onStatus, ...props }: NativeVideoPlayerProps) {
  assertVideoRequest({ width, height, ...props });
  if (typeof createElement !== "function") throw new Error("NativeVideoPlayer's browser build needs react-native-web");
  const media = useRef<Media | null>(null);
  const latest = useRef({ props, onStatus });
  useLayoutEffect(() => { latest.current = { props, onStatus }; });
  const report = (status: NativeVideoStatus["status"]) => {
    const element = media.current, { props: current } = latest.current;
    latest.current.onStatus({
      sourceId: current.sourceId, status, positionUs: micros(element?.currentTime ?? 0), durationUs: micros(element?.duration ?? 0),
      seekToken: current.seekToken ?? "", error: status === "error" ? element?.error?.message || "The browser could not play this source" : "",
    });
  };
  useEffect(() => {
    const element = media.current; if (!element) return;
    element.muted = props.muted ?? false;
    element.volume = props.volume ?? 1;
    element.playbackRate = props.rate ?? 1;
  }, [props.muted, props.volume, props.rate]);
  useEffect(() => {
    const element = media.current; if (!element) return;
    if (props.paused) element.pause();
    else element.play().catch(() => report("error"));
  }, [props.paused, props.uri]);
  useEffect(() => {
    const element = media.current;
    if (element && props.seekToken) element.currentTime = (props.seekTimeUs ?? 0) / 1e6;
  }, [props.seekToken]);
  return createElement("video", {
    ref: (node: Media | null) => { media.current = node; },
    src: props.uri, "aria-label": props.label, playsInline: true, preload: "metadata",
    style: { width, height, display: "block", objectFit: "contain", backgroundColor: "black" },
    onLoadStart: () => report("loading"), onCanPlay: () => report(media.current?.paused ? "ready" : "playing"),
    onPlay: () => report("playing"), onPause: () => report("paused"), onEnded: () => report("ended"),
    onSeeked: () => report(media.current?.paused ? "paused" : "playing"), onError: () => report("error"),
  });
}
