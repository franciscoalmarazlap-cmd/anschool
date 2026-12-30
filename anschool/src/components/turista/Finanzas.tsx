'use client';

import { useState } from 'react';
import { useTr } from '@/components/admin/ui';
import { TABLERO } from '@/modules/turista/engine/board';
import { ECON, limiteBanco, multaSat, propsDe, totalConInteres } from '@/modules/turista/engine/economia';
import { fechaLocal } from '@/modules/turista/engine/racha';
import type { EstadoJuego } from '@/modules/turista/engine/types';
import { fmt, type Enviar } from './tipos';

export default function Finanzas({ estado, yo, enviar, ocupado, onSatPreguntas }: { estado: EstadoJuego; yo: string; enviar: Enviar; ocupado: boolean; onSatPreguntas: () => void }) {
  const tr = useTr();
  const e = estado.empresas[yo];
  const [monto, setMonto] = useState(100);
  const [con, setCon] = useState('');
  const [rol, setRol] = useState<'prestar' | 'pedir'>('pedir');
  const [pm, setPm] = useState(100);
  const [pi, setPi] = useState(10);
  const [pp, setPp] = useState(3);
  if (!e) return null;
  const otros = Object.values(estado.empresas).filter((x) => x.id !== yo);
  const mios = estado.prestamos.filter((p) => (p.deudor === yo || p.acreedor === yo) && p.estado !== 'rechazado' && p.estado !== 'pagado');
  const entrantes = estado.prestamos.filter((p) => p.estado === 'propuesto' && p.propone !== yo && (p.deudor === yo || p.acreedor === yo));
  const esperandoMia = estado.prestamos.filter((p) => p.tipo === 'alumna' && p.estado === 'incumplido' && p.esperandoAcreedora && p.acreedor === yo);
  const nombre = (id: string | null) => (id && estado.empresas[id] ? estado.empresas[id].nombre : tr('Banco', 'Bank'));
  const hoy = fechaLocal(Date.now());
  const multa = multaSat(e.ancoins);
  const limite = limiteBanco(estado, yo);
  const deudaBanco = estado.prestamos.filter((p) => p.tipo === 'banco' && p.deudor === yo && (p.estado === 'activo' || p.estado === 'incumplido')).reduce((a, p) => a + p.restante, 0);
  return (
    <section className="space-y-3" aria-label={tr('Finanzas', 'Finance')}>
      {e.auditoria > 0 ? (
        <div className="rounded-2xl border border-amber-400/40 bg-amber-400/5 p-3">
          <p className="text-sm font-black text-amber-300">
            🏛️ {tr('Auditoría del SAT', 'SAT audit')} · {tr('turnos restantes', 'turns left')}: {e.auditoria}
          </p>
          <p className="text-xs text-slate-400">{tr('Sal esperando turnos (cada tiro cuenta), respondiendo 2 preguntas difíciles o pagando multa.', 'Leave by waiting turns (each roll counts), answering 2 hard questions or paying a fine.')}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className="btn btn-ghost" disabled={ocupado || e.auditoriaIntento === hoy || !!e.pendiente} onClick={onSatPreguntas}>
              {e.auditoriaIntento === hoy ? tr('Intento de hoy usado', "Today's attempt used") : tr('Responder 2 preguntas', 'Answer 2 questions')}
            </button>
            <button type="button" className="btn btn-primary" disabled={ocupado || e.ancoins < multa} onClick={() => void enviar({ tipo: 'sat_multa' })}>
              {tr('Pagar multa', 'Pay fine')} {fmt(multa)}
            </button>
          </div>
        </div>
      ) : null}

      {e.deudas.length ? (
        <div className="rounded-2xl border border-red-500/40 bg-red-500/5 p-3">
          <p className="text-sm font-black text-red-300">
            ⚠️ {tr('Tienes deudas pendientes', 'You have pending debts')}
          </p>
          <ul className="mt-1 text-xs text-slate-300">
            {e.deudas.map((d, i) => (
              <li key={i}>
                {fmt(d.monto)} AnCoins → {nombre(d.acreedor)} ({d.motivo})
              </li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-slate-400">{tr('Consigue fondos: préstamo, alianza, hipoteca/venta, o pierde 50 XP. Si nada alcanza, quiebra.', 'Raise funds: loan, alliance, mortgage/sale, or lose 50 XP. If nothing works, go bankrupt.')}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className="btn btn-ghost" disabled={ocupado} onClick={() => void enviar({ tipo: 'pagar_deuda' })}>
              {tr('Pagar ahora', 'Pay now')}
            </button>
            <button type="button" className="btn btn-ghost" disabled={ocupado} onClick={() => void enviar({ tipo: 'perdonar_xp' })}>
              {tr('Perder 50 XP', 'Lose 50 XP')}
            </button>
            <button type="button" className="btn btn-ghost !text-red-300" disabled={ocupado} onClick={() => void enviar({ tipo: 'quiebra' })}>
              {tr('Declarar quiebra', 'Declare bankruptcy')}
            </button>
          </div>
        </div>
      ) : null}

      <div className="rounded-2xl border border-emerald-500/25 bg-[#080808] p-3">
        <p className="text-sm font-black">{tr('Préstamo bancario', 'Bank loan')}</p>
        <p className="text-xs text-slate-400">
          {ECON.bancoInteres}% · {ECON.bancoPlazo} {tr('vueltas', 'laps')} · {tr('Crédito disponible', 'Credit available')}: {fmt(Math.max(0, limite - deudaBanco))}
        </p>
        <div className="mt-2 flex items-center gap-2">
          <input className="input w-28" type="number" min={ECON.bancoMinimo} step={10} value={monto} onChange={(ev) => setMonto(parseInt(ev.target.value, 10) || 0)} aria-label={tr('Monto', 'Amount')} />
          <span className="text-xs text-slate-400">
            {tr('Total a pagar', 'Total to repay')}: {fmt(totalConInteres(monto, ECON.bancoInteres))}
          </span>
          <button type="button" className="btn btn-primary ml-auto" disabled={ocupado || monto < ECON.bancoMinimo} onClick={() => void enviar({ tipo: 'prestamo_banco', monto })}>
            {tr('Pedir', 'Borrow')}
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-[#080808] p-3">
        <p className="text-sm font-black">{tr('Préstamo entre alumnas', 'Peer loan')}</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <select className="input" value={con} onChange={(ev) => setCon(ev.target.value)} aria-label={tr('Con', 'With')}>
            <option value="">{tr('Elige empresa…', 'Pick company…')}</option>
            {otros.map((o) => (
              <option key={o.id} value={o.id}>
                {o.nombre}
              </option>
            ))}
          </select>
          <select className="input" value={rol} onChange={(ev) => setRol(ev.target.value as 'prestar' | 'pedir')}>
            <option value="pedir">{tr('Le pido prestado', 'I ask to borrow')}</option>
            <option value="prestar">{tr('Le presto', 'I lend')}</option>
          </select>
          <label className="text-xs text-slate-400">
            {tr('Monto', 'Amount')}
            <input className="input" type="number" min={10} value={pm} onChange={(ev) => setPm(parseInt(ev.target.value, 10) || 0)} />
          </label>
          <label className="text-xs text-slate-400">
            {tr('Interés %', 'Interest %')}
            <input className="input" type="number" min={0} max={50} value={pi} onChange={(ev) => setPi(parseInt(ev.target.value, 10) || 0)} />
          </label>
          <label className="text-xs text-slate-400">
            {tr('Plazo (vueltas)', 'Term (laps)')}
            <input className="input" type="number" min={1} max={10} value={pp} onChange={(ev) => setPp(parseInt(ev.target.value, 10) || 1)} />
          </label>
          <p className="self-end text-xs text-slate-400">
            {tr('Cuota por vuelta', 'Installment per lap')}: {fmt(Math.ceil(totalConInteres(pm, pi) / Math.max(1, pp)))}
          </p>
        </div>
        <button type="button" className="btn btn-primary mt-2" disabled={ocupado || !con} onClick={() => void enviar({ tipo: 'prestamo_proponer', con, rol, monto: pm, interes: pi, plazoVueltas: pp })}>
          {tr('Proponer', 'Propose')}
        </button>
      </div>

      {entrantes.map((p) => (
        <div key={p.id} className="rounded-2xl border border-sky-400/40 bg-sky-400/5 p-3 text-sm">
          <p>
            {nombre(p.propone)} {p.acreedor === p.propone ? tr('te ofrece', 'offers you') : tr('te pide', 'asks you for')} <b>{fmt(p.monto)}</b> · {p.interes}% · {p.plazoVueltas} {tr('vueltas', 'laps')} · {tr('cuota', 'installment')} {fmt(p.cuota)}
          </p>
          <div className="mt-2 flex gap-2">
            <button type="button" className="btn btn-primary" disabled={ocupado} onClick={() => void enviar({ tipo: 'prestamo_responder', prestamoId: p.id, aceptar: true })}>
              {tr('Aceptar', 'Accept')}
            </button>
            <button type="button" className="btn btn-ghost" disabled={ocupado} onClick={() => void enviar({ tipo: 'prestamo_responder', prestamoId: p.id, aceptar: false })}>
              {tr('Rechazar', 'Decline')}
            </button>
          </div>
        </div>
      ))}

      {mios.length ? (
        <div className="rounded-2xl border border-line bg-[#080808] p-3">
          <p className="text-sm font-black">{tr('Mis préstamos', 'My loans')}</p>
          <ul className="mt-1 space-y-1.5 text-xs text-slate-300">
            {mios.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-2">
                <span>
                  {p.deudor === yo ? tr('Debo a', 'I owe') : tr('Me debe', 'Owes me')} {p.deudor === yo ? nombre(p.acreedor) : nombre(p.deudor)} · {fmt(p.restante)} · {tr('cuota', 'inst.')} {fmt(p.cuota)} · <b>{p.estado}</b>
                </span>
                {p.deudor === yo && p.estado === 'activo' ? (
                  <button type="button" className="btn btn-ghost !px-2 !py-1 text-xs" disabled={ocupado || e.ancoins < p.restante} onClick={() => void enviar({ tipo: 'pagar_prestamo', prestamoId: p.id })}>
                    {tr('Liquidar', 'Settle')}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {esperandoMia.map((p) => {
        const props = propsDe(estado, p.deudor);
        return (
          <div key={p.id} className="rounded-2xl border border-amber-400/40 bg-amber-400/5 p-3 text-sm">
            <p className="font-black text-amber-300">
              {nombre(p.deudor)} {tr('incumplió. Debe', 'defaulted. Owes')} {fmt(p.restante)}
            </p>
            <p className="text-xs text-slate-400">{tr('Elige una propiedad acorde (si vale más, pagas la diferencia) o perdona la deuda.', 'Pick a matching property (if worth more you pay the difference) or forgive the debt.')}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {props.map((i) => (
                <button key={i} type="button" className="btn btn-ghost !px-2 !py-1 text-xs" disabled={ocupado} onClick={() => void enviar({ tipo: 'elegir_propiedad_deuda', prestamoId: p.id, casilla: i })}>
                  {TABLERO[i].bandera} {TABLERO[i].codigo} · {fmt(estado.paises[String(i)].invertido)}
                </button>
              ))}
              <button type="button" className="btn btn-ghost !px-2 !py-1 text-xs" disabled={ocupado} onClick={() => void enviar({ tipo: 'elegir_propiedad_deuda', prestamoId: p.id, casilla: -1 })}>
                {tr('Perdonar', 'Forgive')}
              </button>
            </div>
          </div>
        );
      })}
    </section>
  );
}
