import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"
import { isSupabaseConfigured } from "@/lib/env"
import { logServerError } from "@/server/errors"

export type RegistrationAccessSnapshot = {
  mode: "open" | "queue" | "queued" | "admitted" | "full" | "closed"
  slabId: string | null
  slabName: string | null
  quantityLimit: number | null
  seatsHeld: number | null
  remaining: number | null
  requiresToken: boolean
  accessToken: string | null
  expiresAt: string | null
  position: number | null
  message: string | null
}

function asSnapshot(data: Record<string, unknown> | null): RegistrationAccessSnapshot {
  const modeRaw = typeof data?.mode === "string" ? data.mode : "closed"
  const mode = (
    ["open", "queue", "queued", "admitted", "full", "closed"].includes(modeRaw) ? modeRaw : "closed"
  ) as RegistrationAccessSnapshot["mode"]
  return {
    mode,
    slabId: typeof data?.slab_id === "string" ? data.slab_id : null,
    slabName: typeof data?.slab_name === "string" ? data.slab_name : null,
    quantityLimit: typeof data?.quantity_limit === "number" ? data.quantity_limit : null,
    seatsHeld: typeof data?.seats_held === "number" ? data.seats_held : null,
    remaining: typeof data?.remaining === "number" ? data.remaining : null,
    requiresToken: data?.requires_token === true,
    accessToken: typeof data?.access_token === "string" ? data.access_token : null,
    expiresAt: typeof data?.expires_at === "string" ? data.expires_at : null,
    position: typeof data?.position === "number" ? data.position : null,
    message: typeof data?.message === "string" ? data.message : null,
  }
}

export async function claimRegistrationAccess(
  sessionKey: string,
  slabId?: string | null,
  heartbeat = false,
): Promise<RegistrationAccessSnapshot> {
  if (!isSupabaseConfigured()) {
    return {
      mode: "closed",
      slabId: null,
      slabName: null,
      quantityLimit: null,
      seatsHeld: null,
      remaining: null,
      requiresToken: false,
      accessToken: null,
      expiresAt: null,
      position: null,
      message: "Registration is not connected yet.",
    }
  }
  const admin = createAdminClient()
  const { data, error } = await admin.rpc("claim_registration_access", {
    p_session_key: sessionKey,
    p_slab_id: slabId || null,
    p_heartbeat: heartbeat === true,
  })
  if (error) {
    logServerError("registration_access", error)
    return {
      mode: "closed",
      slabId: null,
      slabName: null,
      quantityLimit: null,
      seatsHeld: null,
      remaining: null,
      requiresToken: false,
      accessToken: null,
      expiresAt: null,
      position: null,
      message: "Registration access could not be checked. Refresh and try again.",
    }
  }
  const snapshot = asSnapshot((data ?? null) as Record<string, unknown> | null)
  // Keep capacity numbers server-side only; public clients must not see remaining/sold counts.
  return {
    ...snapshot,
    quantityLimit: null,
    seatsHeld: null,
    remaining: null,
  }
}