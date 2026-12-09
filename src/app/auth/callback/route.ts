import { NextResponse } from "next/server"
import { createServerSupabase } from "@/lib/supabase/server"
import { userMustChangePassword } from "@/server/delegate-account"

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

  const supabase = await createServerSupabase()
  if (code) {
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
    if (exchangeError) {
      return NextResponse.redirect(new URL("/login?error=expired", url.origin))
    }
  }
  const { data: userData } = await supabase.auth.getUser()
  if (userMustChangePassword(userData.user)) {
    return NextResponse.redirect(new URL("/delegate/change-password", url.origin))
  }
  return NextResponse.redirect(new URL("/delegate", url.origin))
}