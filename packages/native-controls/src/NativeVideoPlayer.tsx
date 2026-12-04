import {Host} from '@expo/ui';
import {requireNativeView} from 'expo';
import {Platform,type NativeSyntheticEvent} from 'react-native';
import type {NativeVideoPlayerProps,NativeVideoStatus} from './NativeVideoPlayer.types.ts';
import {assertVideoRequest} from './NativeVideoPlayer.types.ts';
export type {NativeVideoPlayerProps,NativeVideoStatus} from './NativeVideoPlayer.types.ts';
const NativeView=requireNativeView<Omit<NativeVideoPlayerProps,'width'|'height'|'onStatus'>&{onStatus:(event:NativeSyntheticEvent<NativeVideoStatus>)=>void}>('NYCTronInstruments','TronVideoPlayerView');
/** AVPlayerLayer on iOS, VideoView/MediaPlayer on Android. The app owns audio-focus policy and playback intent. Mount this stable leaf above changing panel layouts. */
export function NativeVideoPlayer({width,height,onStatus,...props}:NativeVideoPlayerProps){
 if(!['ios','android'].includes(Platform.OS))throw new Error('NativeVideoPlayer requires its iOS or Android adapter');
 assertVideoRequest({width,height,...props});
 return <Host style={{width,height}}><NativeView {...props} muted={props.muted??false} volume={props.volume??1} rate={props.rate??1} seekTimeUs={props.seekTimeUs??0} seekToken={props.seekToken??''} onStatus={event=>{const s=event.nativeEvent;if(s.sourceId!==props.sourceId||!['loading','ready','playing','paused','ended','error'].includes(s.status)||![s.positionUs,s.durationUs].every(n=>Number.isSafeInteger(n)&&n>=0))return;onStatus(s);}}/></Host>;
}
