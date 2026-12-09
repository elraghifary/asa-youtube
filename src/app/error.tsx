'use client'

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid flex-1 place-items-center p-6 text-center">
      <div>
        <h1 className="text-lg font-semibold">Couldn’t Load Videos</h1>
        <p className="mt-1 text-neutral-600">Check your internet connection, then try again.</p>
        <button
          onClick={reset}
          className="mt-4 min-h-11 rounded-lg bg-neutral-900 px-5 font-medium text-white hover:bg-neutral-700"
        >
          Try Again
        </button>
      </div>
    </main>
  )
}
