export const DIETARY_PREFERENCES = ["Veg", "Non-veg", "Jain"] as const

export type DietaryPreference = (typeof DIETARY_PREFERENCES)[number]

export function isDietaryPreference(value: string): value is DietaryPreference {
  return (DIETARY_PREFERENCES as readonly string[]).includes(value)
}
