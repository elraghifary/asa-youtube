'use client'

import { useActionState, useState } from 'react'
import { EYE, EYE_OFF, Icon } from '@/component/element/icon'
import { login } from '@/app/parents/login/action/auth'

export default function LoginForm({ next }: { next?: string }) {
  const [error, action, pending] = useActionState(login, '')
  const [show, setShow] = useState(false)
  return (
    <form action={action} className="mt-6 space-y-3">
      {next && <input type="hidden" name="next" value={next} />}
      <label htmlFor="password" className="block text-sm font-medium">
        Password
      </label>
      <div className="relative">
        <input
          id="password"
          name="password"
          type={show ? 'text' : 'password'}
          autoComplete="current-password"
          autoFocus
          required
          aria-invalid={!!error}
          aria-describedby={error ? 'login-error' : undefined}
          className="h-11 w-full rounded-lg border border-neutral-300 bg-transparent pr-11 pl-3 text-base outline-none focus:border-blue-700"
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          aria-label={show ? 'Hide password' : 'Show password'}
          aria-pressed={show}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center text-neutral-600 hover:text-neutral-900"
        >
          <Icon d={show ? EYE_OFF : EYE} size={20} />
        </button>
      </div>
      {error && (
        <p id="login-error" role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      <button
        disabled={pending}
        className="min-h-11 w-full rounded-lg bg-neutral-900 px-4 font-medium text-white hover:bg-neutral-700 disabled:opacity-50"
      >
        {pending ? 'Checking…' : 'Log In'}
      </button>
    </form>
  )
}
