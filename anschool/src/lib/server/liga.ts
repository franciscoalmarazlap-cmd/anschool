import { sbRest } from '@/lib/server/sb';

export async function addLeaguePoints(userId: string, points: number): Promise<boolean> {
  if (!Number.isFinite(points) || points <= 0) return false;
  const now = new Date().toISOString();
  const ligas = await sbRest<Array<{ id: string }>>(
    `ligas_semanales?estado=eq.activa&inicia=lte.${encodeURIComponent(now)}&termina=gte.${encodeURIComponent(now)}&select=id&limit=1`,
    { service: true }
  );
  const liga = ligas[0];
  if (!liga) return false;
  const rows = await sbRest<Array<{ puntos: number }>>(
    `ligas_puntos?liga_id=eq.${liga.id}&user_id=eq.${encodeURIComponent(userId)}&select=puntos&limit=1`,
    { service: true }
  );
  const total = (rows[0]?.puntos ?? 0) + Math.round(points);
  await sbRest('ligas_puntos', {
    service: true,
    method: 'POST',
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: { liga_id: liga.id, user_id: userId, puntos: total, actualizado_en: new Date().toISOString() }
  });
  return true;
}
