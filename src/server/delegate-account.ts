import "server-only"
import { randomInt } from "node:crypto"
import { isStaff } from "@/domain/permissions"
import type { AppRole } from "@/domain/types"
import { createAdminClient } from "@/lib/supabase/admin"

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"

export const MUST_CHANGE_PASSWORD_FLAG = "must_change_password"

export function createDelegatePassword() {
  let password = ""
  for (let index = 0; index < 12; index += 1) password += alphabet[randomInt(alphabet.length)]
  return password
}

export function userMustChangePassword(user: { app_metadata?: Record<string, unknown> } | null | undefined): boolean {
  return user?.app_metadata?.[MUST_CHANGE_PASSWORD_FLAG] === true
}

async function findAuthUser(email: string) {
  const admin = createAdminClient()
  const target = email.toLowerCase()
  for (let page = 1; page <= 10; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 })
    if (error || data.users.length === 0) return null
    const found = data.users.find((user) => user.email?.toLowerCase() === target)
    if (found) return found
    if (data.users.length < 200) return null
  }
  return null
}

function mergeMustChange(appMetadata: Record<string, unknown> | undefined): Record<string, unknown> {
  return { ...(appMetadata ?? {}), [MUST_CHANGE_PASSWORD_FLAG]: true }
}

/** Creates or resets a delegate login with a one-time password for the welcome email. */
export async function provisionWelcomeCredentials(
  email: string,
  fullName: string,
): Promise<{ userId: string; oneTimePassword: string }> {
  const admin = createAdminClient()
  const oneTimePassword = createDelegatePassword()
  const created = await admin.auth.admin.createUser({
    email,
    password: oneTimePassword,
    email_confirm: true,
    user_metadata: { full_name: fullName },
    app_metadata: mergeMustChange(undefined),
  })
  if (!created.error && created.data.user) {
    return { userId: created.data.user.id, oneTimePassword }
  }

  const existing = await findAuthUser(email)
  if (!existing) throw new Error("The delegate login could not be created.")
  const { data: roles } = await admin.from("user_roles").select("role").eq("user_id", existing.id)
  const assigned = (roles ?? []).map((row) => row.role).filter((role): role is AppRole => typeof role === "string")
  if (isStaff(assigned)) throw new Error("staff_account")

  const updated = await admin.auth.admin.updateUserById(existing.id, {
    password: oneTimePassword,
    app_metadata: mergeMustChange(existing.app_metadata as Record<string, unknown> | undefined),
  })
  if (updated.error) throw new Error(updated.error.message)

  return { userId: existing.id, oneTimePassword }
}

/** During checkout: create delegate auth user if missing. Does not reset an existing password. */
export async function ensureDelegateAccount(email: string, fullName: string): Promise<{ userId: string; password: string | null }> {
  const admin = createAdminClient()
  const password = createDelegatePassword()
  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
    app_metadata: mergeMustChange(undefined),
  })
  if (!created.error && created.data.user) return { userId: created.data.user.id, password }

  const existing = await findAuthUser(email)
  if (!existing) throw new Error("The delegate login could not be created.")
  const { data: roles } = await admin.from("user_roles").select("role").eq("user_id", existing.id)
  const assigned = (roles ?? []).map((row) => row.role).filter((role): role is AppRole => typeof role === "string")
  if (isStaff(assigned)) return { userId: existing.id, password: null }
  return { userId: existing.id, password: null }
}

export async function clearMustChangePassword(userId: string): Promise<void> {
  const admin = createAdminClient()
  const { data, error } = await admin.auth.admin.getUserById(userId)
  if (error || !data.user) throw new Error("user_not_found")
  // GoTrue merges app_metadata — deleting a key does not remove it. Set false explicitly.
  const { error: updateError } = await admin.auth.admin.updateUserById(userId, {
    app_metadata: {
      ...(data.user.app_metadata ?? {}),
      [MUST_CHANGE_PASSWORD_FLAG]: false,
    },
  })
  if (updateError) throw new Error(updateError.message)

  const { data: verified, error: verifyError } = await admin.auth.admin.getUserById(userId)
  if (verifyError || !verified.user) throw new Error("user_not_found")
  if (userMustChangePassword(verified.user)) {
    throw new Error("must_change_password_clear_failed")
  }
}