import {createContext,useContext,type ComponentProps} from 'react'
import {Text,useColorScheme,type ColorValue} from 'nitro-ui-renderer'

type Palette = {surface:ColorValue, foreground:ColorValue, muted:ColorValue}
const defaults = {
  light:{surface:'#ffffff',foreground:'#181a1d',muted:'#525962'},
  dark:{surface:'#1c1d20',foreground:'#f5f6f7',muted:'#c3c7cf'}
}
export const DesktopTheme = createContext<{light:Palette,dark:Palette}>(defaults)
export function usePalette() {
  const theme = useContext(DesktopTheme)
  const scheme = useColorScheme()
  return scheme === 'dark' ? theme.dark : theme.light
}
export function Label(props:ComponentProps<typeof Text>) {
  const palette = usePalette()
  return <Text color={palette.foreground} {...props}/>
}
