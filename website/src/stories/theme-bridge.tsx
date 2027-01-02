import { DocumentContainer } from '../../../packages/ui/src/components/html/Document.web';
import React, {type ReactNode} from 'react';

// Uniwind scopes CSS variables at the subtree boundary on web.
export function ScopedVariables({variables,children}:{variables:React.CSSProperties;children:ReactNode}){
  return <DocumentContainer style={{display:'contents',...variables}}>{children}</DocumentContainer>
}
export function ScopedTheme({theme,children}:{theme:string;children:ReactNode}){
  return <DocumentContainer style={{display:'contents'}} className={theme}>{children}</DocumentContainer>
}
