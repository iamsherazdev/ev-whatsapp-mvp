export function normalizePhone(value: string | null | undefined): string {
  return String(value ?? '').replace(/[^0-9]/g, '').trim()
}
