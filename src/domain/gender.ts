export const GENDER_OPTIONS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
] as const

export type GenderOption = (typeof GENDER_OPTIONS)[number]["value"]

export function isGenderOption(value: string): value is GenderOption {
  return GENDER_OPTIONS.some((option) => option.value === value)
}

export function genderLabel(value: string): string {
  return GENDER_OPTIONS.find((option) => option.value === value)?.label ?? ""
}
