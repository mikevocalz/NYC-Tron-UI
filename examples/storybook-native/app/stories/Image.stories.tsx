import React from 'react';
import { useWindowDimensions } from 'react-native';
import { Image } from '../../../../packages/ui/src/components/content/Image';
import { Photo } from '../../../../packages/ui/src/components/content/Photo';

export default { title: 'UI/Image' };

const skyline = require('./skyline.png');
function Skyline({ photo = false }: { photo?: boolean }) {
  const { width } = useWindowDimensions();
  const props = {
    alt: 'The evening sun behind the Manhattan skyline',
    aspectRatio: 2.1,
    style: { width: Math.max(1, Math.min(640, width - 48)), maxWidth: '100%' as const },
  };
  return photo
    ? <Photo {...props} image={{ src: skyline }} />
    : <Image {...props} source={skyline} />;
}

export const Default = { render: () => <Skyline /> };
export const CoverPhoto = { render: () => <Skyline photo /> };
