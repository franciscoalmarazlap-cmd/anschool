import { sbRest } from '@/lib/server/sb';
import { payloadsParaAlumno, type EntregaSync, type PayloadSync, type PremioFila } from '@/lib/almarazSync';

interface PerfilMin {
  id: string;
  id_alumno: string | null;
}

export async function perfilPorIdAlumno(idAlumno: string): Promise<PerfilMin | null> {
  const rows = await sbRest<PerfilMin[]>(`perfiles?id_alumno=eq.${encodeURIComponent(idAlumno)}&select=id,id_alumno&limit=1`, { service: true });
  return rows[0] ?? null;
}

export async function payloadsDeUsuario(userId: string, idAlumno: string): Promise<{ payloads: PayloadSync[]; premioIds: string[] }> {
  const entregasRaw = await sbRest<Array<{ estado: string; calificacion: number | null; enlace: string; practicas: { codigo_practica: string; tipo: string } | null }>>(
    `entregas_practicas?user_id=eq.${encodeURIComponent(userId)}&select=estado,calificacion,enlace,practicas(codigo_practica,tipo)`,
    { service: true }
  );
  const entregas: EntregaSync[] = entregasRaw
    .filter((e) => e.practicas)
    .map((e) => ({ codigo_practica: e.practicas!.codigo_practica, tipo: e.practicas!.tipo, estado: e.estado, calificacion: e.calificacion === null ? null : Number(e.calificacion), enlace: e.enlace }));
  const premios = await sbRest<Array<PremioFila & { id: string }>>(
    `recompensas?user_id=eq.${encodeURIComponent(userId)}&estado=in.(aprobada,sincronizada)&select=id,codigo,tipo,descripcion,valor,puesto,estado`,
    { service: true }
  );
  return {
    payloads: payloadsParaAlumno({ idAlumno, entregas, premios }),
    premioIds: premios.filter((p) => p.estado === 'aprobada').map((p) => p.id)
  };
}

export async function marcarSincronizados(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  await sbRest(`recompensas?id=in.(${ids.join(',')})&estado=eq.aprobada`, {
    service: true,
    method: 'PATCH',
    prefer: 'return=minimal',
    body: { estado: 'sincronizada' }
  });
}

export async function empujarAAlmaraz(url: string, secreto: string, payloads: PayloadSync[]): Promise<{ enviados: number; fallidos: number }> {
  let enviados = 0;
  let fallidos = 0;
  for (const p of payloads) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${secreto}` },
        body: JSON.stringify(p),
        signal: AbortSignal.timeout(8000),
        cache: 'no-store'
      });
      if (res.ok) enviados += 1;
      else fallidos += 1;
    } catch {
      fallidos += 1;
    }
  }
  return { enviados, fallidos };
}
