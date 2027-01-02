import { createFileRoute, ClientOnly } from '@tanstack/react-router'
import { lazy } from 'react'

const Docs = lazy(() => import('../../../src/App'))
export const Route = createFileRoute('/$')({
  ssr: false,
  component: () => <ClientOnly><Docs /></ClientOnly>,
})
