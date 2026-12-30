import { NextResponse } from 'next/server';
import { handleAiGet, handleAiPost } from '@/lib/server/aiHandler';
import { clientIp } from '@/lib/server/sb';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 40;

export async function GET() {
  const reply = handleAiGet();
  return NextResponse.json(reply.json, { status: reply.status });
}

export async function POST(request: Request) {
  let raw: unknown = null;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ ok: false, attempts: [], configured: [], error: 'JSON inválido' }, { status: 400 });
  }
  const reply = await handleAiPost(raw, clientIp(request));
  return NextResponse.json(reply.json, { status: reply.status });
}
