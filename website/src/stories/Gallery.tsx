import {PictureImage} from '../../../packages/ui/src/components/html/Document.web';
import {Heading, Link, Section} from '../../../packages/ui/src/components/html/semantic.web';
import React from 'react';

type Item = {id:string; label:string};
export function Gallery({title, items}:{title:string; items:Item[]}) {
  return <Section className="tron-gallery">
    <Heading level={1}>{title}</Heading>
    <Section className="tron-gallery-grid" aria-label="Component previews">
      {items.map(({id,label}) =>
        <Link key={id} target="_top" href={'./?path=/story/'+id+'--default'}>
          <PictureImage alt="" src={'../previews/'+id+'.jpg'} width={560} height={340} loading="lazy"/>
          {label}
        </Link>)}
    </Section>
  </Section>
}
