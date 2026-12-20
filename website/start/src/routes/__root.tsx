import { DocumentRoot, DocumentTitle, Stylesheet, DocumentHead, DocumentBody, DocumentContainer } from '../../../../packages/ui/src/components/html/Document.web'
import { ClientOnly, createRootRoute, HeadContent, Outlet, Scripts } from '@tanstack/react-router'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width,initial-scale=1' },
      { name: 'description', content: 'NYC-Tron UI components for React Native and Expo. Try examples and explore props and platform support.' },
    ],
  }),
  component: Document,
})

// Each permalink has its own title and relative asset depth in the static export.
const title = typeof document === 'undefined' ? 'Documentation | NYC-Tron UI' : document.title
const stylesheet = typeof document === 'undefined' ? '/theme.css'
  : document.querySelector('link[rel="stylesheet"][href$="theme.css"]')?.getAttribute('href') ?? '/theme.css'

function Document() {
  return (
    <DocumentRoot lang="en">
      <DocumentHead>
        <HeadContent />
        <DocumentTitle>{title}</DocumentTitle>
        <Stylesheet href={stylesheet} />
      </DocumentHead>
      <DocumentBody><DocumentContainer id="root"><ClientOnly><Outlet /></ClientOnly></DocumentContainer><Scripts /></DocumentBody>
    </DocumentRoot>
  )
}
