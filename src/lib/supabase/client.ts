import { createBrowserClient } from '@supabase/ssr'

const FALLBACK_URL = 'https://placeholder.supabase.co'
const FALLBACK_KEY = 'placeholder-anon-key'

function cleanEnv(value: string | undefined): string {
  if (!value) return ''
  return value.trim().replace(/^["']|["']$/g, '')
}

export function createClient() {
  const rawUrl = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL)
  const rawKey = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)

  const isValidUrl =
    rawUrl.startsWith('https://') || rawUrl.startsWith('http://')

  const url = isValidUrl ? rawUrl : FALLBACK_URL
  const key = rawKey.length > 0 ? rawKey : FALLBACK_KEY

  return createBrowserClient(url, key)
}