import {registerApp} from 'nitro-ui-renderer'
import {DesktopLab} from './index.tsx'
import {SourceList,WindowToolbar} from '../src/windows.tsx'
registerApp(()=> <DesktopLab SourceList={SourceList} WindowToolbar={WindowToolbar}/>)
