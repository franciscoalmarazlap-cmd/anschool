import { NextResponse } from 'next/server';
import { supabaseAnonKey, supabaseUrl } from '@/lib/supabase/config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (process.env.NODE_ENV === 'production') return NextResponse.json({ ok: false }, { status: 404 });
  const url = supabaseUrl();
  const llave = supabaseAnonKey();
  const secreta = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY ?? '').trim();
  const avisos: string[] = [];
  if (!url) avisos.push('Falta NEXT_PUBLIC_SUPABASE_URL en .env.local');
  else if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) avisos.push('La URL debe verse así: https://TU-PROYECTO.supabase.co (sin /rest ni diagonal final)');
  if (!llave) avisos.push('Falta NEXT_PUBLIC_SUPABASE_ANON_KEY (aquí va la llave sb_publishable_...)');
  if (!secreta) avisos.push('Falta SUPABASE_SERVICE_ROLE_KEY (aquí va la llave sb_secret_...)');
  let conexion: string = 'no probada';
  if (url && llave) {
    try {
      const r = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: llave } });
      conexion = r.ok ? 'ok' : `error ${r.status}`;
      if (!r.ok) avisos.push('Supabase respondió con error: revisa que la llave sea la correcta del proyecto');
    } catch {
      conexion = 'sin conexión';
      avisos.push('No se pudo conectar con Supabase: revisa la URL y tu internet');
    }
  }
  return NextResponse.json({
    urlConfigurada: Boolean(url),
    llavePublicaConfigurada: Boolean(llave),
    llaveSecretaConfigurada: Boolean(secreta),
    conexion,
    avisos,
    nota: 'Después de editar .env.local detén npm run dev con Ctrl+C y vuelve a ejecutarlo. El archivo debe llamarse .env.local y estar junto a package.json.'
  });
}
