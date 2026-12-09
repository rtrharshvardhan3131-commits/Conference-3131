import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import { authCookieOptions } from "@/lib/supabase/auth-cookie-options"

export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return NextResponse.next()

  let response = NextResponse.next({ request })
  const supabase = createServerClient(url, key, {
    cookieOptions: authCookieOptions,
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value)
        })
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options)
        })
        Object.entries(headers).forEach(([header, value]) => {
          response.headers.set(header, value)
        })
      },
    },
  })

  const { data } = await supabase.auth.getClaims()
  const signedIn = Boolean(data?.claims?.sub)
  const path = request.nextUrl.pathname
  const { data: userData } = await supabase.auth.getUser()
  const mustChangePassword = userData.user?.app_metadata?.must_change_password === true

  if (signedIn && path.startsWith("/delegate") && path !== "/delegate/change-password" && mustChangePassword) {
    const redirect = NextResponse.redirect(new URL("/delegate/change-password", request.url))
    response.cookies.getAll().forEach((cookie) => {
      redirect.cookies.set(cookie)
    })
    return redirect
  }
  if (signedIn && path === "/delegate/change-password" && !mustChangePassword) {
    return NextResponse.redirect(new URL("/delegate", request.url))
  }

  const needsAuth = path.startsWith("/admin") || path.startsWith("/delegate")
  if (needsAuth && !signedIn) {
    const redirect = NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(path)}`, request.url))
    response.cookies.getAll().forEach((cookie) => {
      redirect.cookies.set(cookie)
    })
    for (const header of ["cache-control", "expires", "pragma"]) {
      const value = response.headers.get(header)
      if (value) redirect.headers.set(header, value)
    }
    return redirect
  }
  return response
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
}
