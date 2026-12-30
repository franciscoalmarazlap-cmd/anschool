import { GRUPOS_ORDEN, paisesDeGrupo, TABLERO } from './board';
import { propsDe } from './economia';
import { ladoDe } from './eventos';
import type { EstadoJuego } from './types';

export interface Logro {
  codigo: string;
  emoji: string;
  es: string;
  en: string;
  descEs: string;
  descEn: string;
  ganado: boolean;
  actual: number;
  meta: number;
}

export function logros(S: EstadoJuego, id: string): Logro[] {
  const e = S.empresas[id];
  if (!e) return [];
  const props = propsDe(S, id);
  const st = e.stats;
  const lados = new Set(props.map((i) => ladoDe(TABLERO[i])).filter((x) => x !== null));
  const grupos = GRUPOS_ORDEN.filter((g) => paisesDeGrupo(g).every((x) => S.paises[String(x.idx)].owner === id)).length;
  const niv4 = props.filter((i) => S.paises[String(i)].nivel >= 4).length;
  const aliados = S.alianzas.filter((a) => a.estado === 'activa' && (a.a === id || a.b === id)).length;
  const examenes = st ? st.examenes : 0;
  const promedio = st && st.examenes > 0 ? st.examenPct / st.examenes : 0;
  const satOk = st ? (st.satResp > 0 && st.satAciertos === st.satResp ? 1 : 0) : 0;
  const premios = (S.premiosEvento ?? []).filter((p) => p.ganador === id).length;
  const mk = (codigo: string, emoji: string, es: string, en: string, descEs: string, descEn: string, actual: number, meta: number): Logro => ({ codigo, emoji, es, en, descEs, descEn, ganado: actual >= meta, actual: Math.min(actual, meta), meta });
  return [
    mk('primera', '🏢', 'Primera empresa', 'First company', 'Compra tu primer país.', 'Buy your first country.', props.length, 1),
    mk('explorador', '🌍', 'Explorador', 'Explorer', 'Ten 8 países.', 'Own 8 countries.', props.length, 8),
    mk('magnate', '💎', 'Magnate', 'Tycoon', 'Ten 16 países.', 'Own 16 countries.', props.length, 16),
    mk('continental', '🧭', 'Presencia global', 'Global presence', 'Ten un país en cada lado del tablero.', 'Own a country on every side of the board.', lados.size, 4),
    mk('grupo', '🏆', 'Grupo completo', 'Full group', 'Completa un grupo de color: renta ×2.', 'Complete a color group: rent ×2.', grupos, 1),
    mk('corporativo', '🏙️', 'Corporativo Global', 'Global Corporate', 'Lleva un país al nivel 4.', 'Take a country to level 4.', niv4, 1),
    mk('vuelta', '🏁', 'Primera vuelta', 'First lap', 'Completa una vuelta.', 'Complete one lap.', e.vueltas, 1),
    mk('viajero', '✈️', 'Viajero frecuente', 'Frequent flyer', 'Completa 5 vueltas.', 'Complete 5 laps.', e.vueltas, 5),
    mk('sat', '🏛️', 'Sobreviviste al SAT', 'SAT survivor', 'Responde bien todo el SAT.', 'Answer the whole SAT correctly.', satOk, 1),
    mk('estudioso', '📚', 'Estudioso', 'Studious', 'Haz 3 exámenes.', 'Take 3 exams.', examenes, 3),
    mk('excelencia', '🎓', 'Excelencia', 'Excellence', 'Promedio de 90% o más en al menos 2 exámenes.', '90% average or more over at least 2 exams.', examenes >= 2 && promedio >= 90 ? 1 : 0, 1),
    mk('cobrador', '💸', 'Cobrador', 'Rent collector', 'Cobra 500 AnCoins en rentas.', 'Collect 500 AnCoins in rents.', st ? st.rentasCobradas : 0, 500),
    mk('aliado', '🤝', 'Buen socio', 'Good partner', 'Ten una alianza activa.', 'Have an active alliance.', aliados, 1),
    mk('comunicador', '💬', 'Comunicador', 'Communicator', 'Envía 5 reacciones.', 'Send 5 reactions.', st ? st.reacciones : 0, 5),
    mk('evento', '🥇', 'Campeón del evento', 'Event champion', 'Gana un evento semanal.', 'Win a weekly event.', premios, 1)
  ];
}
