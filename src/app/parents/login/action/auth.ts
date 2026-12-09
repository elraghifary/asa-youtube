'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { PARENT_COOKIE, parentToken, isPassword, safeNext } from '@/common/auth'

export async function login(_: string, form: FormData): Promise<string> {
  if (!(await isPassword(String(form.get('password') ?? '')))) {
    await new Promise(r => setTimeout(r, 800)) // ponytail: slows guessing; add real rate limiting if this is ever exposed widely
    return 'Wrong password. Try again.'
  }
  ;(await cookies()).set(PARENT_COOKIE, await parentToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30 // stay logged in for 30 days on this device
  })
  redirect(safeNext(form.get('next')))
}

export async function logout() {
  ;(await cookies()).delete(PARENT_COOKIE)
  redirect('/')
}
