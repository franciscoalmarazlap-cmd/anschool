'use client';

import { useApp } from '@/lib/appContext';
import { pick } from '@/lib/i18n';
import { useTr } from '@/components/admin/ui';
import { datoPais, GRUPO_INFO, NOMBRE_NIVEL, paisesDeGrupo, RENTA_PCT, TABLERO, ZONA_INFO, CONTINENTE_INFO } from '@/modules/turista/engine/board';
import { bonoVuelta, costoEvolucion, ECON, monopolio, renta } from '@/modules/turista/engine/economia';
import type { EstadoJuego } from '@/modules/turista/engine/types';
import EdificioIcono from './Edificio';
import { fmt } from './tipos';

export default function TarjetaCasilla({ estado, idx, yo }: { estado: EstadoJuego; idx: number; yo: string }) {
  const tr = useTr();
  const { lang } = useApp();
  const c = TABLERO[idx];
  if (!c) return null;
  if (c.tipo !== 'pais') {
    const info: Record<string, { es: string; en: string }> = {
      salida: { es: `Cada vez que pasas por aquí cobras 100 AnCoins y 250 XP, más el bono por vuelta de cada país que tengas.`, en: `Each time you pass here you earn 100 AnCoins and 250 XP, plus the lap bonus of every country you own.` },
      sat: { es: 'Auditoría del SAT: debes esperar turnos, pagar la multa o responder 2 preguntas difíciles para salir. Aquí no hay cárcel: el SAT revisa tus cuentas.', en: 'SAT audit: wait turns, pay the fine or answer 2 hard questions to leave. There is no jail here: the SAT reviews your books.' },
      impuesto: { es: `Declaración anual: pagas ${ECON.impuestoPct}% de tu efectivo más ${ECON.impuestoPorProp} AnCoins por cada país en nivel 2 o más.`, en: `Annual tax return: you pay ${ECON.impuestoPct}% of your cash plus ${ECON.impuestoPorProp} AnCoins for each country at level 2 or higher.` },
      mensaje: { es: 'Mensaje de texto: roba una carta con una recompensa, una sanción, un consejo o una pregunta sorpresa.', en: 'Text message: draw a card with a reward, a penalty, a tip or a surprise question.' },
      correo: { es: 'Correo: roba una carta del mazo de correo con noticias que pueden ayudarte o costarte.', en: 'Email: draw a card from the email deck with news that can help or cost you.' },
      mercado: { es: 'Evento de mercado: roba una carta sorpresa que mueve tu suerte.', en: 'Market event: draw a surprise card that swings your luck.' }
    };
    return (
      <div className="relative overflow-hidden rounded-2xl border-2 border-amber-400/60 bg-gradient-to-br from-[#1e3a8a] to-[#0a1640] p-3 text-white">
        <p className="text-base font-black">
          <span className="mr-2 text-2xl">{c.bandera}</span>
          {pick(lang, c.nombre)}
        </p>
        <p className="mt-1 text-xs leading-5 text-sky-100">{pick(lang, info[c.tipo] ?? info.mensaje)}</p>
      </div>
    );
  }
  const g = GRUPO_INFO[c.grupo ?? ''];
  const z = ZONA_INFO[c.zona!];
  const p = estado.paises[String(idx)];
  const dueno = p.owner ? estado.empresas[p.owner] : null;
  const mono = monopolio(estado, idx);
  const grupo = paisesDeGrupo(c.grupo ?? '');
  const dato = datoPais(c.codigo);
  return (
    <article className="relative overflow-hidden rounded-2xl border-2 bg-[#fffbea] shadow-lg" style={{ borderColor: g.color, color: '#0f1b45' }}>
      <span className="tt-holo" aria-hidden="true" />
      <header className="flex items-center gap-3 px-3 py-2 text-white" style={{ background: `linear-gradient(135deg, ${g.color}, ${g.color}bb)` }}>
        <span className="text-4xl drop-shadow">{c.bandera}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-black leading-tight drop-shadow">{pick(lang, c.nombre)}</p>
          <p className="text-[11px] font-bold opacity-95">
            {pick(lang, CONTINENTE_INFO[c.continente!])} · {pick(lang, g)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-bold uppercase opacity-90">{pick(lang, z)}</p>
          <p className="text-lg font-black">🪙 {c.valor}</p>
        </div>
      </header>
      <div className="space-y-2 p-3 text-xs">
        <p className="rounded-lg bg-white/70 px-2 py-1.5 leading-5">💡 {pick(lang, dato)}</p>
        <div className="overflow-hidden rounded-lg border" style={{ borderColor: `${g.color}66` }}>
          <table className="w-full text-center">
            <thead>
              <tr className="text-[10px] font-black uppercase text-white" style={{ background: g.color }}>
                <th className="px-1 py-1 text-left">{tr('Nivel', 'Level')}</th>
                <th>{tr('Renta', 'Rent')}</th>
                <th>{tr('Con grupo', 'Full group')}</th>
                <th>{tr('Bono vuelta', 'Lap bonus')}</th>
                <th>{tr('Costo', 'Cost')}</th>
              </tr>
            </thead>
            <tbody>
              {[1, 2, 3, 4].map((n) => {
                const base = Math.round(c.valor * RENTA_PCT[n - 1]);
                const actual = p.owner && p.nivel === n;
                return (
                  <tr key={n} className={actual ? 'font-black' : ''} style={actual ? { background: `${g.color}33` } : undefined}>
                    <td className="px-1 py-1 text-left">{pick(lang, NOMBRE_NIVEL[n])}</td>
                    <td>{base}</td>
                    <td>{base * 2}</td>
                    <td>+{bonoVuelta(idx, n)}</td>
                    <td>{n === 1 ? c.valor : costoEvolucion(idx, n - 1)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div>
          <p className="mb-1 text-[10px] font-black uppercase text-slate-500">{tr('Grupo de color', 'Color group')}</p>
          <ul className="flex flex-wrap gap-1.5">
            {grupo.map((x) => {
              const o = estado.paises[String(x.idx)].owner;
              const em = o ? estado.empresas[o] : null;
              return (
                <li key={x.idx} className="flex items-center gap-1 rounded-full border bg-white px-2 py-0.5 font-bold" style={{ borderColor: em ? em.color : '#cbd5e1' }}>
                  <span>{x.bandera}</span>
                  <span>{pick(lang, x.nombre)}</span>
                  <span className="h-2.5 w-2.5 rounded-full border border-slate-400" style={{ background: em ? em.color : 'transparent' }} />
                </li>
              );
            })}
          </ul>
        </div>
        <div className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5" style={{ background: dueno ? `${dueno.color}33` : '#e2e8f0' }}>
          {dueno ? (
            <>
              <div className="flex items-center gap-2">
                <EdificioIcono forma={dueno.forma} color={dueno.color} nivel={Math.max(1, p.nivel)} tam={44} />
                <div>
                  <p className="font-black">
                    {dueno.id === yo ? tr('Es tuyo', 'You own it') : `${tr('Dueño', 'Owner')}: ${dueno.nombre}`}
                  </p>
                  <p>
                    N{p.nivel} · {tr('Renta actual', 'Current rent')} <b>{fmt(renta(estado, idx))}</b>
                    {mono ? ' ×2' : ''}
                    {p.hipotecado ? ` · ${tr('Hipotecado', 'Mortgaged')}` : ''}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <p className="font-black">{tr('Disponible para comprar por', 'Available to buy for')} 🪙 {c.valor}</p>
          )}
        </div>
      </div>
    </article>
  );
}
