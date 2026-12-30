import { createHmac, timingSafeEqual } from 'node:crypto';
import { isAlumnoId, normalizeAlumnoId } from '@/lib/almaraz';

export interface LinkFields {
  idAlumno: string;
  curso: string;
  generacion: string;
}

function fieldsAreSafe(fields: LinkFields): boolean {
  return !fields.idAlumno.includes('|') && !fields.curso.includes('|') && !fields.generacion.includes('|');
}

function digest(secret: string, fields: LinkFields, exp: number): string {
  return createHmac('sha256', secret).update(`${fields.idAlumno}|${fields.curso}|${fields.generacion}|${exp}`).digest('hex');
}

export function signLink(secret: string, fields: LinkFields, ttlSeconds: number, nowMs: number = Date.now()): string {
  if (!fieldsAreSafe(fields)) throw new Error('Los campos del enlace no pueden contener "|"');
  const exp = Math.floor(nowMs / 1000) + Math.max(60, Math.floor(ttlSeconds));
  return `${exp}.${digest(secret, fields, exp)}`;
}

export function verifyLink(secret: string, fields: LinkFields, token: string, nowMs: number = Date.now()): boolean {
  if (!secret || !token || !fieldsAreSafe(fields)) return false;
  const dot = token.indexOf('.');
  if (dot < 1) return false;
  const exp = Number(token.slice(0, dot));
  const sig = token.slice(dot + 1);
  if (!Number.isInteger(exp) || exp * 1000 <= nowMs) return false;
  const expected = Buffer.from(digest(secret, fields, exp), 'utf8');
  const given = Buffer.from(sig, 'utf8');
  if (expected.length !== given.length) return false;
  return timingSafeEqual(expected, given);
}

export interface VinculacionInput {
  idAlmaraz?: string;
  curso?: string;
  generacion?: string;
  token?: string;
  secret: string;
  nowMs: number;
  existing: { estado: 'pendiente' | 'vinculado'; id_almaraz: string } | null;
}

export type VinculacionDecision =
  | { ok: true; fila: { id_almaraz: string; curso: string; generacion: string; estado: 'pendiente' | 'vinculado' } }
  | { ok: false; error: string; status: number };

export function decidirVinculacion(input: VinculacionInput): VinculacionDecision {
  const id = normalizeAlumnoId(input.idAlmaraz ?? '');
  if (!isAlumnoId(id)) return { ok: false, error: 'ID de alumno inválido (formato An_XXXXX)', status: 400 };
  const curso = (input.curso ?? '').trim();
  const generacion = (input.generacion ?? '').trim();
  if (input.token) {
    const valid = verifyLink(input.secret, { idAlumno: id, curso, generacion }, input.token, input.nowMs);
    if (!valid) return { ok: false, error: 'Enlace de vinculación inválido o vencido', status: 400 };
    return { ok: true, fila: { id_almaraz: id, curso, generacion, estado: 'vinculado' } };
  }
  if (input.existing && input.existing.estado === 'vinculado') {
    return { ok: false, error: 'Tu cuenta ya está vinculada. Para cambiarla pide un enlace nuevo a Almaraz Academy.', status: 409 };
  }
  return { ok: true, fila: { id_almaraz: id, curso: '', generacion: '', estado: 'pendiente' } };
}
