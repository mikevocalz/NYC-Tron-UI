import type { ReactNode } from 'react'
import { SplitView } from './SplitView.ts'

export type ShellProps = {
  sidebar: (showDetail: () => void) => ReactNode
  detail: ReactNode
  inspector?: ReactNode
  inspectorTitle?: string
  sidebarWidth?: number
  inspectorWidth?: number
  minimumDetailWidth?: number
  initialRouteName?: "Sidebar" | "Detail"
  placeholder?: ReactNode
}

// Mount inside the host's NavigationContainer. The consumer owns route IDs and session state.
export function DesktopShell({sidebar,detail,inspector,inspectorTitle,...layout}: ShellProps) {
  const options = {inspector, inspectorTitle, headerShown:true}
  return <SplitView.Navigator {...layout}>
    <SplitView.Screen name="Sidebar" options={options}>
      {({navigation}) => <>{sidebar(() => navigation.showDetail('Detail'))}</>}
    </SplitView.Screen>
    <SplitView.Screen name="Detail" options={options}>{() => <>{detail}</>}</SplitView.Screen>
  </SplitView.Navigator>
}
