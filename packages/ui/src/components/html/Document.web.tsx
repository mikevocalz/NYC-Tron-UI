import {createElement, type ComponentProps} from "react";

// Document nodes must also render on the server, before the RNW app mounts.
export const DocumentRoot = (props: ComponentProps<"html">) => createElement("html", props);
export const DocumentHead = (props: ComponentProps<"head">) => createElement("head", props);
export const DocumentBody = (props: ComponentProps<"body">) => createElement("body", props);
export const DocumentContainer = (props: ComponentProps<"div">) => createElement("div", props);
