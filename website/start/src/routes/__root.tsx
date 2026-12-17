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

function Document() {
  return (
    <html lang="en">
      <head><HeadContent /></head>
      <body><div id="root"><ClientOnly><Outlet /></ClientOnly></div><Scripts /></body>
    </html>
  )
}
