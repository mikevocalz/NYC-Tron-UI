import React, {type ReactNode} from 'react';

// Uniwind scopes CSS variables at the subtree boundary on web.
export function ScopedVariables({variables,children}:{variables:React.CSSProperties;children:ReactNode}){
  return <div style={{display:'contents',...variables}}>{children}</div>
}
export function ScopedTheme({theme,children}:{theme:string;children:ReactNode}){
  return <div style={{display:'contents'}} className={theme}>{children}</div>
}
