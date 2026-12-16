import {Link,Text} from "./html/semantic.web.tsx";
import {LinkButtonBody,type LinkButtonProps} from "./LinkButton.shared.tsx";
export type {LinkButtonProps,LinkButtonVariant} from "./LinkButton.shared.tsx";

/** Web: a real `<a href>` styled as a Button. */
export function LinkButton(props:LinkButtonProps){
  return <LinkButtonBody {...props} Link={Link} Text={Text}/>;
}
