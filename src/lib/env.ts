export function getEnv(name: string, fallback = ''): string {
  return process.env[name] ?? fallback
}

export function getEnvNumber(name: string, fallback: number): number {
  const value = process.env[name]
  if (!value) return fallback
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

export function isMockWhatsApp(): boolean {
  return String(process.env.MOCK_WHATSAPP ?? 'true').toLowerCase() === 'true'
}
