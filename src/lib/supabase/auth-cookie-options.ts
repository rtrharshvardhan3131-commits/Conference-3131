/** Keep auth cookies as long as the browser allows (Chrome caps near 400 days). */
export const AUTH_COOKIE_MAX_AGE_SECONDS = 400 * 24 * 60 * 60

export const authCookieOptions = {
  path: "/",
  sameSite: "lax" as const,
  maxAge: AUTH_COOKIE_MAX_AGE_SECONDS,
}
