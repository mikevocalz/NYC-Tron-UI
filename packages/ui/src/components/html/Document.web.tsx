import {createElement, type ComponentProps} from "react";

// Document nodes must also render on the server, before the RNW app mounts.
export const DocumentRoot = (props: ComponentProps<"html">) => createElement("html", props);
export const DocumentHead = (props: ComponentProps<"head">) => createElement("head", props);
export const DocumentBody = (props: ComponentProps<"body">) => createElement("body", props);
export const DocumentContainer = (props: ComponentProps<"div">) => createElement("div", props);

export const DocumentTitle = (props: ComponentProps<"title">) => createElement("title", props);
export const Stylesheet = ({href}: {href:string}) => createElement("link", {rel:"stylesheet",href});
export const InlineFrame = (props: ComponentProps<"iframe"> & {title:string;src:string}) => createElement("iframe", props);
export const PictureImage = (props: ComponentProps<"img"> & {alt:string;src:string}) => createElement("img", props);
export const DownloadLink = (props: ComponentProps<"a"> & {download:string;href:string}) => createElement("a", props);
