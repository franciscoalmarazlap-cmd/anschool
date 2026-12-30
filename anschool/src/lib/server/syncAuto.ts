import { destinoSync } from '@/lib/almarazSync';
import { empujarAAlmaraz, marcarSincronizados, payloadsDeUsuario } from '@/lib/server/almarazData';

export async function sincronizarSilencioso(userId: string, idAlumno: string | null | undefined): Promise<void> {
  const destino = destinoSync(process.env.ALMARAZ_SYNC_URL);
  const secreto = (process.env.ALMARAZ_SYNC_SECRET ?? '').trim();
  if (!destino || !secreto || !idAlumno) return;
  try {
    const { payloads, premioIds } = await payloadsDeUsuario(userId, idAlumno);
    const r = await empujarAAlmaraz(destino, secreto, payloads);
    if (r.fallidos === 0) await marcarSincronizados(premioIds);
  } catch {
    return;
  }
}
