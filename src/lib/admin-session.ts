import { SignJWT, jwtVerify } from 'jose'

export const PASSAGE_ADMIN_COOKIE = 'passage_admin_session'

function secret(): Uint8Array {
  const pwd = process.env.PASSAGE_ADMIN_PASSWORD
  if (!pwd) throw new Error('PASSAGE_ADMIN_PASSWORD is not set')
  return new TextEncoder().encode(pwd)
}

export async function signAdminToken(): Promise<string> {
  return new SignJWT({ admin: true })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('8h')
    .sign(secret())
}

export async function isAdminSession(
  jar: Readonly<{ get: (name: string) => { value?: string } | undefined }>,
): Promise<boolean> {
  const token = jar.get(PASSAGE_ADMIN_COOKIE)?.value
  if (!token) return false
  try {
    if (!process.env.PASSAGE_ADMIN_PASSWORD) return false
    await jwtVerify(token, secret())
    return true
  } catch {
    return false
  }
}
