'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, Loader2, Lock, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/lib/appContext';
import { Aviso, Campo, Vacio, fechaCorta, useTr } from '@/components/admin/ui';

interface Liga {
  id: string;
  nombre: string;
  modo: string;
  inicia: string;
  termina: string;
  estado: 'activa' | 'cerrada';
}

interface Recompensa {
  id: string;
  liga_id: string | null;
  puesto: number;
  puntaje_minimo: number | null;
  tipo: 'cupon' | 'beca' | 'personalizada';
  descripcion: string;
  valor: string;
  codigo: string | null;
  id_alumno: string | null;
  estado: string;
}

interface FilaRanking {
  user_id: string;
  puesto: number;
  puntos: number;
  nombre: string;
  id_alumno: string | null;
}

interface Datos {
  ligas: Liga[];
  definidas: Recompensa[];
  premios: Recompensa[];
  activa_id: string | null;
  ranking: FilaRanking[];
}

export default function TorneoAdmin() {
  const tr = useTr();
  const { lang, notify } = useApp();
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState('');
  const [nombre, setNombre] = useState('');
  const [modo, setModo] = useState('puntos');
  const [inicioDia, setInicioDia] = useState('1');
  const [duracion, setDuracion] = useState('7');
  const [bono, setBono] = useState('2');
  const [puesto, setPuesto] = useState('1');
  const [minimo, setMinimo] = useState('');
  const [tipo, setTipo] = useState('cupon');
  const [descripcion, setDescripcion] = useState('');
  const [valor, setValor] = useState('');

  const cargar = useCallback(async () => {
    const r = await apiFetch<Datos>('/api/admin/torneo');
    if (r.ok && r.data) {
      setDatos(r.data);
      setError('');
    } else setError(r.error);
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const accion = async (promesa: Promise<{ ok: boolean; error: string }>, mensaje: string) => {
    const r = await promesa;
    if (!r.ok) setError(r.error);
    else {
      setError('');
      notify(mensaje);
    }
    void cargar();
  };

  const crearLiga = () => {
    if (!nombre.trim()) {
      setError(tr('Escribe un nombre', 'Enter a name'));
      return;
    }
    void accion(
      apiFetch('/api/admin/torneo?recurso=liga', {
        method: 'POST',
        body: { nombre: nombre.trim(), modo, inicio_dia: Number(inicioDia), duracion_dias: Number(duracion), bono_jefe: Number(bono) }
      }),
      tr('Liga creada', 'League created')
    );
    setNombre('');
  };

  const crearPremio = () => {
    if (!descripcion.trim()) {
      setError(tr('Describe el premio', 'Describe the prize'));
      return;
    }
    const p = Number(puesto);
    const body: Record<string, unknown> = { puesto: p, tipo, descripcion: descripcion.trim(), valor: valor.trim() };
    if (p === 0) body.puntaje_minimo = Number(minimo);
    if (p === 0 && !Number.isFinite(Number(minimo))) {
      setError(tr('Indica el puntaje mínimo', 'Enter the minimum score'));
      return;
    }
    void accion(apiFetch('/api/admin/torneo?recurso=recompensa', { method: 'POST', body }), tr('Premio definido', 'Prize defined'));
    setDescripcion('');
    setValor('');
  };

  const cerrar = (l: Liga) => {
    if (!window.confirm(tr(`¿Cerrar "${l.nombre}" y generar premios?`, `Close "${l.nombre}" and generate prizes?`))) return;
    void accion(apiFetch('/api/admin/torneo/cerrar', { method: 'POST', body: { liga_id: l.id } }), tr('Semana cerrada', 'Week closed'));
  };

  const dias = [tr('Domingo', 'Sunday'), tr('Lunes', 'Monday'), tr('Martes', 'Tuesday'), tr('Miércoles', 'Wednesday'), tr('Jueves', 'Thursday'), tr('Viernes', 'Friday'), tr('Sábado', 'Saturday')];
  const etiquetaPuesto = (r: Recompensa) => (r.puesto > 0 ? `${r.puesto}.º` : `≥ ${r.puntaje_minimo ?? 0} pts`);

  if (!datos) {
    return (
      <div className="space-y-3">
        {error ? <Aviso tipo="error">{error}</Aviso> : null}
        <div className="flex h-32 items-center justify-center gap-2 text-sm font-bold text-muted">
          <Loader2 size={18} className="animate-spin" aria-hidden="true" />
          {tr('Cargando…', 'Loading…')}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black tracking-tight">{tr('Recompensas y torneo', 'Rewards and tournament')}</h1>
      {error ? <Aviso tipo="error">{error}</Aviso> : null}

      <section className="card space-y-3 p-4" aria-label={tr('Nueva liga', 'New league')}>
        <h2 className="font-black">{tr('Nueva liga semanal', 'New weekly league')}</h2>
        <div className="grid gap-3 sm:grid-cols-5">
          <Campo etiqueta={tr('Nombre', 'Name')}>
            <input className="input w-full" value={nombre} maxLength={100} onChange={(e) => setNombre(e.target.value)} />
          </Campo>
          <Campo etiqueta={tr('Modo', 'Mode')}>
            <select className="input w-full" value={modo} onChange={(e) => setModo(e.target.value)}>
              <option value="puntos">{tr('Liga por puntos', 'Points league')}</option>
              <option value="duelo">{tr('Duelo relámpago 1v1', 'Lightning duel 1v1')}</option>
              <option value="jefe">{tr('Jefe final', 'Final boss')}</option>
            </select>
          </Campo>
          <Campo etiqueta={tr('Día de inicio', 'Start day')}>
            <select className="input w-full" value={inicioDia} onChange={(e) => setInicioDia(e.target.value)}>
              {dias.map((d, i) => (
                <option key={i} value={i}>
                  {d}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta={tr('Duración (días)', 'Duration (days)')}>
            <input className="input w-full" type="number" min={1} max={31} value={duracion} onChange={(e) => setDuracion(e.target.value)} />
          </Campo>
          <Campo etiqueta={tr('Bono del jefe (×)', 'Boss bonus (×)')}>
            <input className="input w-full" type="number" min={1} max={10} value={bono} onChange={(e) => setBono(e.target.value)} />
          </Campo>
        </div>
        <button type="button" className="btn btn-primary" onClick={crearLiga}>
          <Plus size={16} aria-hidden="true" />
          {tr('Crear liga', 'Create league')}
        </button>
      </section>

      <section className="space-y-2">
        <h2 className="font-black">{tr('Ligas', 'Leagues')}</h2>
        {datos.ligas.length === 0 ? (
          <Vacio>{tr('Aún no hay ligas.', 'No leagues yet.')}</Vacio>
        ) : (
          <ul className="space-y-2">
            {datos.ligas.map((l) => (
              <li key={l.id} className="card-flat flex flex-wrap items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-black">{l.nombre}</p>
                  <p className="text-xs text-muted">
                    {l.modo} · {fechaCorta(l.inicia, lang)} → {fechaCorta(l.termina, lang)}
                  </p>
                </div>
                <span className={`chip ${l.estado === 'activa' ? 'text-emerald-400' : 'text-muted'}`}>{l.estado === 'activa' ? tr('Activa', 'Active') : tr('Cerrada', 'Closed')}</span>
                {l.estado === 'activa' ? (
                  <button type="button" className="btn btn-ghost" onClick={() => cerrar(l)}>
                    <Lock size={16} aria-hidden="true" />
                    {tr('Cerrar semana', 'Close week')}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      {datos.ranking.length > 0 ? (
        <section className="space-y-2">
          <h2 className="font-black">{tr('Ranking de la liga activa', 'Active league ranking')}</h2>
          <ol className="card-flat divide-y divide-line">
            {datos.ranking.map((f) => (
              <li key={f.user_id} className="flex items-center gap-3 p-2 text-sm">
                <span className="w-8 font-black">{f.puesto}</span>
                <span className="flex-1 truncate font-bold">{f.nombre || '—'}</span>
                <span className="font-mono text-xs text-muted">{f.id_alumno ?? tr('sin vincular', 'unlinked')}</span>
                <span className="font-black">{f.puntos}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <section className="card space-y-3 p-4" aria-label={tr('Premios', 'Prizes')}>
        <h2 className="font-black">{tr('Premios definidos (1.º, 2.º, 3.º o puntaje mínimo)', 'Defined prizes (1st, 2nd, 3rd or minimum score)')}</h2>
        <div className="grid gap-3 sm:grid-cols-5">
          <Campo etiqueta={tr('Puesto', 'Place')}>
            <select className="input w-full" value={puesto} onChange={(e) => setPuesto(e.target.value)}>
              <option value="1">1.º</option>
              <option value="2">2.º</option>
              <option value="3">3.º</option>
              <option value="0">{tr('Puntaje mínimo', 'Minimum score')}</option>
            </select>
          </Campo>
          {puesto === '0' ? (
            <Campo etiqueta={tr('Puntos mínimos', 'Minimum points')}>
              <input className="input w-full" type="number" min={0} value={minimo} onChange={(e) => setMinimo(e.target.value)} />
            </Campo>
          ) : null}
          <Campo etiqueta={tr('Tipo', 'Type')}>
            <select className="input w-full" value={tipo} onChange={(e) => setTipo(e.target.value)}>
              <option value="cupon">{tr('Cupón de descuento', 'Discount coupon')}</option>
              <option value="beca">{tr('Curso gratis (beca 100%)', 'Free course (100% scholarship)')}</option>
              <option value="personalizada">{tr('Personalizada', 'Custom')}</option>
            </select>
          </Campo>
          <Campo etiqueta={tr('Descripción', 'Description')}>
            <input className="input w-full" value={descripcion} maxLength={300} onChange={(e) => setDescripcion(e.target.value)} />
          </Campo>
          <Campo etiqueta={tr('Valor (p. ej. 30%)', 'Value (e.g. 30%)')}>
            <input className="input w-full" value={valor} maxLength={120} onChange={(e) => setValor(e.target.value)} />
          </Campo>
        </div>
        <button type="button" className="btn btn-primary" onClick={crearPremio}>
          <Plus size={16} aria-hidden="true" />
          {tr('Agregar premio', 'Add prize')}
        </button>
        {datos.definidas.length === 0 ? (
          <Vacio>{tr('Sin premios definidos.', 'No prizes defined.')}</Vacio>
        ) : (
          <ul className="space-y-1.5">
            {datos.definidas.map((r) => (
              <li key={r.id} className="flex items-center gap-2 rounded-xl bg-card-2 p-2 text-sm">
                <span className="chip font-black">{etiquetaPuesto(r)}</span>
                <span className="chip">{r.tipo}</span>
                <span className="min-w-0 flex-1 truncate">
                  {r.descripcion} {r.valor ? `· ${r.valor}` : ''}
                </span>
                <button type="button" className="btn btn-ghost" aria-label={tr('Eliminar', 'Delete')} onClick={() => void accion(apiFetch(`/api/admin/torneo?recurso=recompensa&id=${r.id}`, { method: 'DELETE' }), tr('Premio eliminado', 'Prize deleted'))}>
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="font-black">{tr('Premios generados', 'Generated prizes')}</h2>
        {datos.premios.length === 0 ? (
          <Vacio>{tr('Se generan al cerrar una semana.', 'They are generated when a week is closed.')}</Vacio>
        ) : (
          <ul className="space-y-1.5">
            {datos.premios.map((r) => (
              <li key={r.id} className="card-flat flex flex-wrap items-center gap-2 p-2 text-sm">
                <span className="chip font-black">{r.puesto}.º</span>
                <span className="font-mono text-xs">{r.codigo}</span>
                <span className="min-w-0 flex-1 truncate">
                  {r.descripcion} · {r.id_alumno ?? tr('alumno sin ID', 'student without ID')}
                </span>
                <span className="chip">{r.estado}</span>
                {r.estado === 'pendiente' ? (
                  <button type="button" className="btn btn-primary" onClick={() => void accion(apiFetch('/api/admin/torneo/cerrar', { method: 'PATCH', body: { id: r.id, estado: 'aprobada' } }), tr('Premio aprobado', 'Prize approved'))}>
                    <Check size={16} aria-hidden="true" />
                    {tr('Aprobar', 'Approve')}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
