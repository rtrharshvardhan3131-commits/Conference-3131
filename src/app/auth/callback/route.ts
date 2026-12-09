import { NextResponse } from "next/server"
import { createServerSupabase } from "@/lib/supabase/server"

export async function GET(request: Request) {
  const url = new URL(request.url)
  const code = url.searchParams.get("code")
  const error = url.searchParams.get("error")
  const errorDescription = url.searchParams.get("error_description")?.toLowerCase() ?? ""
  const expired =
    error === "access_denied" ||
    error === "otp_expired" ||
    errorDescription.includes("expired") ||
    errorDescription.includes("invalid")

  if (expired && !code) {
    return NextResponse.redirect(new URL("/login?error=expired", url.origin))
  }

  if (code) {
    const supabase = await createServerSupabase()
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
    if (exchangeError) {
      return NextResponse.redirect(new URL("/login?error=expired", url.origin))
    }
  }
  return NextResponse.redirect(new URL("/delegate", url.origin))
}
