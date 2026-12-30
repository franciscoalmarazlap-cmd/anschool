'use client';

import { useApp } from '@/lib/appContext';
import { pick } from '@/lib/i18n';
import { useTr } from '@/components/admin/ui';
import { NOMBRE_NIVEL, TABLERO, ZONA_INFO } from '@/modules/turista/engine/board';
import { bonoVuelta, costoEvolucion, propsDe, renta, valorNeto } from '@/modules/turista/engine/economia';
import type { EstadoJuego } from '@/modules/turista/engine/types';
import EdificioIcono from './Edificio';
import { Barras, Dona } from './Graficos';
import { fmt, ZONAS, type Enviar } from './tipos';

export default function Portafolio({ estado, yo, enviar, ocupado }: { estado: EstadoJuego; yo: string; enviar: Enviar; ocupado: boolean }) {
  const tr = useTr();
  const { lang } = useApp();
  const e = estado.empresas[yo];
  if (!e) return null;
  const props = propsDe(estado, yo);
  const enAlianza = estado.alianzas.some((a) => a.estado === 'activa' && (a.a === yo || a.b === yo));
  const porZona = ZONAS.map((z) => ({
    etiqueta: pick(lang, ZONA_INFO[z]),
    color: ZONA_INFO[z].color,
    valor: props.filter((i) => TABLERO[i].zona === z).reduce((a, i) => a + estado.paises[String(i)].invertido, 0)
  }));
  const pasivos = props.map((i) => {
    const p = estado.paises[String(i)];
    return { etiqueta: TABLERO[i].codigo, color: ZONA_INFO[TABLERO[i].zona!].color, valor: p.hipotecado ? 0 : bonoVuelta(i, p.nivel) };
  });
  const totalPasivo = pasivos.reduce((a, d) => a + d.valor, 0);
  return (
    <section className="space-y-3" aria-label={tr('Mis Propiedades', 'My Properties')}>
      <div className="grid gap-3 rounded-2xl border border-emerald-500/25 bg-[#080808] p-3 sm:grid-cols-3">
        <div className="text-center">
          <p className="text-[11px] font-bold uppercase text-slate-400">{tr('Valor neto', 'Net worth')}</p>
          <p className="text-2xl font-black text-emerald-300">{fmt(valorNeto(estado, yo))}</p>
          <p className="text-xs text-slate-400">
            {tr('Líquido', 'Cash')}: {fmt(e.ancoins)}
          </p>
        </div>
        <div className="flex items-center justify-center gap-2">
          <Dona datos={porZona} centro={`${props.length}`} tam={96} />
          <ul className="text-[11px] text-slate-300">
            {porZona.map((z) => (
              <li key={z.etiqueta} className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full" style={{ background: z.color }} />
                {z.etiqueta}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-center text-[11px] font-bold uppercase text-slate-400">
            {tr('Ingreso pasivo por vuelta', 'Passive income per lap')}: <span className="text-amber-300">+{fmt(totalPasivo + 100)}</span>
          </p>
          {pasivos.length ? <Barras datos={pasivos.slice(0, 8)} /> : null}
        </div>
      </div>
      {props.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-3 py-6 text-center text-sm text-muted">{tr('Aún no tienes propiedades. ¡Cae en un país y compra tu primera Startup!', 'No properties yet. Land on a country and buy your first Startup!')}</p>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {props.map((i) => {
          const c = TABLERO[i];
          const p = estado.paises[String(i)];
          const z = ZONA_INFO[c.zona!];
          const costo = costoEvolucion(i, p.nivel);
          return (
            <article key={i} className="relative overflow-hidden rounded-2xl bg-[#0a0a0a] p-3" style={{ border: `2px solid ${z.color}`, boxShadow: `0 0 18px ${z.color}44` }}>
              <span className="tt-holo" aria-hidden="true" />
              <header className="flex items-center justify-between">
                <p className="text-sm font-black">
                  <span className="mr-1 text-xl">{c.bandera}</span>
                  {pick(lang, c.nombre)}
                </p>
                <span className="rounded-full px-2 py-0.5 text-[10px] font-black" style={{ background: `${z.color}22`, color: z.color }}>
                  {pick(lang, z)}
                </span>
              </header>
              <div className="mt-2 flex items-center gap-3">
                <EdificioIcono forma={e.forma} color={e.color} nivel={p.nivel} tam={64} />
                <div className="text-xs leading-5 text-slate-300">
                  <p className="font-black text-white">
                    {tr('Nivel', 'Level')} {p.nivel} · {pick(lang, NOMBRE_NIVEL[p.nivel])}
                  </p>
                  <p>
                    {tr('Valor de compra', 'Purchase value')}: <b>{c.valor}</b>
                  </p>
                  <p>
                    {tr('Renta', 'Rent')}: <b className="text-emerald-300">{renta(estado, i)}</b> ({[15, 25, 35, 50][p.nivel - 1]}%)
                  </p>
                  <p>
                    {tr('Bono por vuelta', 'Lap bonus')}: <b className="text-amber-300">+{p.hipotecado ? 0 : bonoVuelta(i, p.nivel)}</b>
                  </p>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-1 text-[10px] font-bold">
                {p.hipotecado ? <span className="rounded bg-red-500/20 px-1.5 py-0.5 text-red-300">{tr('Hipotecada', 'Mortgaged')}</span> : null}
                {enAlianza ? <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-sky-300">{tr('En alianza', 'In alliance')}</span> : null}
                {!p.hipotecado && !enAlianza ? <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-emerald-300">{tr('Activa', 'Active')}</span> : null}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  className="btn btn-primary !px-3 !py-1.5 text-xs"
                  disabled={ocupado || p.nivel >= 4 || p.hipotecado || e.ancoins < costo}
                  onClick={() => void enviar({ tipo: 'evolucionar', casilla: i })}
                >
                  {p.nivel >= 4 ? tr('Nivel máximo', 'Max level') : `${tr('Invertir / Evolucionar', 'Invest / Upgrade')} · ${costo}`}
                </button>
                <button type="button" className="btn btn-ghost !px-2 !py-1.5 text-xs" disabled={ocupado} onClick={() => void enviar({ tipo: p.hipotecado ? 'deshipotecar' : 'hipotecar', casilla: i })}>
                  {p.hipotecado ? tr('Recuperar', 'Redeem') : tr('Hipotecar', 'Mortgage')}
                </button>
                <button type="button" className="btn btn-ghost !px-2 !py-1.5 text-xs" disabled={ocupado} onClick={() => void enviar({ tipo: 'vender', casilla: i })}>
                  {tr('Vender', 'Sell')}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
