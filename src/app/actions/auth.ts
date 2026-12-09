"use server"

import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { isRedirectError } from "next/dist/client/components/redirect-error"
import { ZodError, z } from "zod"
import { isStaff } from "@/domain/permissions"
import { loginSchema } from "@/domain/schemas"
import { appUrl, isSupabaseConfigured } from "@/lib/env"
import { createAdminClient } from "@/lib/supabase/admin"
import { createServerSupabase } from "@/lib/supabase/server"
import { clearMustChangePassword, userMustChangePassword } from "@/server/delegate-account"
import { getActor } from "@/server/session"

export async function signIn(_previous: { message: string }, formData: FormData) {
  if (!isSupabaseConfigured()) return { message: "Sign-in is not connected yet." }
  try {
    const parsed = loginSchema.parse({ email: formData.get("email"), password: formData.get("password") })
    const headerStore = await headers()
    const admin = createAdminClient()
    const subject = headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() || parsed.email
    const { data: allowed } = await admin.rpc("consume_rate_limit", {
      p_action: "login",
      p_subject: subject,
      p_limit: 8,
      p_window_seconds: 900,
    })
    if (allowed !== true) return { message: "Too many sign-in attempts. Please wait and try again." }
    const supabase = await createServerSupabase()
    const { error } = await supabase.auth.signInWithPassword(parsed)
    if (error) return { message: "The email or password was not accepted." }
    const { data: userData } = await supabase.auth.getUser()
    if (userMustChangePassword(userData.user)) redirect("/delegate/change-password")
    const actor = await getActor()
    redirect(actor && isStaff(actor.roles) ? "/admin" : "/delegate")
  } catch (error) {
    if (isRedirectError(error)) throw error
    if (error instanceof ZodError) return { message: error.issues[0]?.message ?? "Check the form and try again." }
    return { message: "Sign-in could not be completed." }
  }
}

const changePasswordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters").max(200),
    confirm: z.string().min(8).max(200),
  })
  .refine((value) => value.password === value.confirm, {
    message: "Passwords do not match.",
    path: ["confirm"],
  })

export async function completeMandatoryPasswordChange(_previous: { message: string }, formData: FormData) {
  if (!isSupabaseConfigured()) return { message: "Sign-in is not connected yet." }
  try {
    const supabase = await createServerSupabase()
    const { data: userData } = await supabase.auth.getUser()
    const user = userData.user
    if (!user) redirect("/login")
    if (!user.email) return { message: "Your account email is missing. Sign in again from the welcome email." }
    if (!userMustChangePassword(user)) redirect("/delegate")

    const parsed = changePasswordSchema.parse({
      password: formData.get("password"),
      confirm: formData.get("confirm"),
    })
    const { error } = await supabase.auth.updateUser({ password: parsed.password })
    if (error) return { message: "The password could not be updated. Try a different one." }

    await clearMustChangePassword(user.id)

    // Force a fresh session cookie so the proxy sees must_change_password cleared.
    const { error: reauthError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: parsed.password,
    })
    if (reauthError) {
      return {
        message: "Your password was saved, but sign-in needs a refresh. Go to Sign in and use your new password.",
      }
    }

    const { data: refreshed } = await supabase.auth.getUser()
    if (userMustChangePassword(refreshed.user)) {
      return {
        message: "Your password was saved, but the portal could not open yet. Sign in again with your new password.",
      }
    }

    redirect("/delegate")
  } catch (error) {
    if (isRedirectError(error)) throw error
    if (error instanceof ZodError) return { message: error.issues[0]?.message ?? "Check the form and try again." }
    return { message: "The password could not be updated." }
  }
}

export async function sendMagicLink(_previous: { message: string }, formData: FormData) {
  if (!isSupabaseConfigured()) return { message: "Sign-in is not connected yet." }
  try {
    const email = String(formData.get("email") ?? "").trim()
    if (!email.includes("@")) return { message: "Enter the email address for the link." }
    const headerStore = await headers()
    const admin = createAdminClient()
    const subject = headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() || email
    const { data: allowed } = await admin.rpc("consume_rate_limit", {
      p_action: "magic_link",
      p_subject: subject,
      p_limit: 5,
      p_window_seconds: 900,
    })
    if (allowed !== true) {
      return { message: "Too many link requests. Please wait a few minutes, then try again." }
    }
    const supabase = await createServerSupabase()
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${appUrl().replace(/\/$/, "")}/auth/callback` },
    })
    if (error) {
      return {
        message:
          "The sign-in link could not be sent. Check the email and try again. If an earlier link expired, request a new one here.",
      }
    }
    redirect("/login?sent=1")
  } catch (error) {
    if (isRedirectError(error)) throw error
    return { message: "The sign-in link could not be sent. Please try again in a moment." }
  }
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabase()
    await supabase.auth.signOut()
  }
  redirect("/")
}
