import type { Metadata } from 'next'
import { Suspense } from 'react'
import LoginForm from '@/app/parents/login/component/login-form'

export const metadata: Metadata = { title: 'Parents', robots: { index: false } }

// Where to go after logging in, e.g. back to "/watch?v=…" to allow that video.
async function Form({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams
  return <LoginForm next={typeof next === 'string' ? next : undefined} />
}

export default function LoginPage(props: PageProps<'/parents/login'>) {
  return (
    <main className="mx-auto w-full max-w-sm px-4 py-12">
      <h1 className="text-xl font-semibold">Parents</h1>
      <p className="mt-1 text-sm text-neutral-600">Enter the parent password to choose which videos can be watched.</p>
      <Suspense fallback={<LoginForm />}>
        <Form searchParams={props.searchParams} />
      </Suspense>
    </main>
  )
}
