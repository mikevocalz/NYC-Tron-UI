import { useLayoutEffect, useRef } from "react";
import { PanResponderDrag } from "./PanResponderDrag.tsx";
import type { DragTransportProps } from "./drag-transport.ts";

// The baseline Qt host has Fabric responder events. Importing RNGH here
// would require its optional C++ module before the first screen mounts.
export function GestureHandlerDrag(props: DragTransportProps) {
  const active = useRef(false);
  const current = useRef(props);
  function cancel() {
    if (!active.current) return;
    active.current = false;
    current.current.onCancel();
  }
  useLayoutEffect(() => {
    current.current = props;
    if (props.disabled) cancel();
  });
  useLayoutEffect(() => cancel, []);
  return (
    <PanResponderDrag disabled={props.disabled}
      onBegin={point => {
        if (current.current.disabled || active.current) return;
        active.current = true;
        current.current.onBegin(point);
      }}
      onMove={(point, touches) => {
        if (touches !== 1) cancel();
        else if (active.current) current.current.onMove(point, touches);
      }}
      onRelease={point => {
        if (!active.current) return;
        active.current = false;
        current.current.onRelease(point);
      }}
      onCancel={cancel}>
      {props.children}
    </PanResponderDrag>
  );
}
