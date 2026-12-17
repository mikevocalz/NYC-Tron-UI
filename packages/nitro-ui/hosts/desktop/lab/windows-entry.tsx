import {registerApp} from 'nitro-ui-renderer'
import {DesktopLab} from './index.tsx'
import {SourceList,WindowToolbar,FilePicker,WindowManager} from '../src/windows.tsx'
registerApp(()=> <DesktopLab SourceList={SourceList} WindowToolbar={WindowToolbar} open={FilePicker.open} newWindow={WindowManager.create}/>)
