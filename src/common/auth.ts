const hex = async (s: string) =>
  Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))).toString('hex')

/** Cookie set by the login page; holds a digest of PARENT_PASSWORD, so changing the password logs everyone out. */
export const PARENT_COOKIE = 'asa_parent'
const tokenOf = (pw: string) => hex(`asa-parent:${pw}`)

/** A path on this site to go to after logging in ("/watch?v=…"); anything else (other sites, "//host") is ignored. */
export const safeNext = (next: unknown) =>
  typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') ? next : '/parents'

/** Is this the parent password? */
export async function isPassword(given: string) {
  const pw = process.env.PARENT_PASSWORD
  return !!pw && (await hex(given)) === (await hex(pw)) // comparing digests: timing reveals nothing about the password
}

/** The cookie value to store after a successful login. */
export const parentToken = () => tokenOf(process.env.PARENT_PASSWORD ?? '')

/** Does this cookie value come from a login with the current password? */
export async function isParent(cookie: string | undefined) {
  const pw = process.env.PARENT_PASSWORD
  if (!pw || !cookie) return false
  return (await hex(cookie)) === (await hex(await tokenOf(pw)))
}
