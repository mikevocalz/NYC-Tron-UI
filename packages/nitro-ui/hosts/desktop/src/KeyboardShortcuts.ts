import {useEffect} from 'react'
import {useRootContext} from 'nitro-ui-renderer'
import {bindKeys, type Controls} from './model.ts'

export function KeyboardShortcuts({platform,items,onSelect}: Controls & {platform:'macos'|'windows'}) {
  const root = useRootContext()
  useEffect(() => bindKeys(root,platform,{items,onSelect}), [root,platform,items,onSelect])
  return null
}
