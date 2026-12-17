import {useSplitView} from 'nitro-ui-navigation'
export function useInspector() {
  const split = useSplitView()
  return {visible:split.isInspectorVisible, show:split.showInspector, hide:split.hideInspector}
}
