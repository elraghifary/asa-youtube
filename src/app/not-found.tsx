import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="grid flex-1 place-items-center p-6 text-center">
      <div>
        <h1 className="text-lg font-semibold">Nothing to Watch Here</h1>
        <p className="mt-1 text-neutral-600">This page doesn’t exist, or the video isn’t on the allowed list.</p>
        <Link
          href="/"
          className="mt-4 inline-grid min-h-11 place-items-center rounded-lg bg-neutral-900 px-5 font-medium text-white hover:bg-neutral-700"
        >
          Go Home
        </Link>
      </div>
    </main>
  )
}
