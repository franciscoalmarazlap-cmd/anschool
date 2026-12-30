export function supabaseUrl(): string {
  return (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
}

export function supabaseAnonKey(): string {
  return (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '').trim();
}

export function isSupabaseConfigured(): boolean {
  return supabaseUrl().length > 0 && supabaseAnonKey().length > 0;
}

export function authHeader(apiKey: string, token?: string): Record<string, string> {
  if (token) return { Authorization: `Bearer ${token}` };
  return apiKey.startsWith('sb_') ? {} : { Authorization: `Bearer ${apiKey}` };
}
