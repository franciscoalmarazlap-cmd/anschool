'use client';

import { useCallback, useEffect, useState } from 'react';
import { Pause, Play, Pencil, Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Aviso, Campo, Vacio, useTr } from '@/components/admin/ui';
import { efectoATexto, normalizarEfecto, parseEfectoTexto } from '@/modules/turista/engine/cartas';
import type { Efecto } from '@/modules/turista/engine/types';
import { TarjetaCarta } from './Mazos';

interface Fila {
  id: string;
  tipo: 'mensaje' | 'correo';
  categoria: 'castigo' | 'recompensa' | 'tip' | 'pregunta';
  titulo: string;
  texto: string;
  efecto: unknown;
  activa: boolean;
}

const VACIA = { id: '', tipo: 'mensaje' as Fila['tipo'], categoria: 'tip' as Fila['categoria'], titulo: '', texto: '', efTipo: 'consejo' as Efecto['tipo'], efValor: 0, activa: true };

export default function CartasAdmin() {
  const tr = useTr();
  const [filas, setFilas] = useState<Fila[] | null>(null);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [f, setF] = useState(VACIA);
  const [textoEf, setTextoEf] = useState('');
  const [filtro, setFiltro] = useState<'todas' | 'mensaje' | 'correo'>('todas');
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(async () => {
    const r = await apiFetch<{ cartas: Fila[] }>('/api/admin/turista/cartas');
    if (r.ok && r.data) setFilas(r.data.cartas);
    else setError(r.error);
  }, []);
  useEffect(() => {
    void cargar();
  }, [cargar]);

  const efecto = (): Efecto => normalizarEfecto({ tipo: f.efTipo, valor: f.efValor });
  const needsValor = f.efTipo === 'ancoins' || f.efTipo === 'xp' || f.efTipo === 'avanzar' || f.efTipo === 'pregunta';

  const guardar = async () => {
    setOcupado(true);
    setError('');
    setOk('');
    const ef = { tipo: f.efTipo, valor: needsValor ? f.efValor : undefined };
    const cuerpo = { tipo: f.tipo, categoria: f.categoria, titulo: f.titulo, texto: f.texto, efecto: ef, activa: f.activa };
    const r = f.id ? await apiFetch('/api/admin/turista/cartas', { method: 'PATCH', body: { id: f.id, ...cuerpo } }) : await apiFetch('/api/admin/turista/cartas', { method: 'POST', body: cuerpo });
    setOcupado(false);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setOk(tr('Carta guardada', 'Card saved'));
    setF(VACIA);
    setTextoEf('');
    void cargar();
  };

  const alternar = async (c: Fila) => {
    const r = await apiFetch('/api/admin/turista/cartas', { method: 'PATCH', body: { id: c.id, activa: !c.activa } });
    if (!r.ok) setError(r.error);
    void cargar();
  };
  const eliminar = async (c: Fila) => {
    if (!window.confirm(tr('¿Eliminar esta carta?', 'Delete this card?'))) return;
    const r = await apiFetch(`/api/admin/turista/cartas?id=${c.id}`, { method: 'DELETE' });
    if (!r.ok) setError(r.error);
    void cargar();
  };
  const editar = (c: Fila) => {
    const e = normalizarEfecto(c.efecto);
    setF({ id: c.id, tipo: c.tipo, categoria: c.categoria, titulo: c.titulo, texto: c.texto, efTipo: e.tipo, efValor: 'valor' in e ? e.valor : 0, activa: c.activa });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const parsear = (v: string) => {
    setTextoEf(v);
    const e = parseEfectoTexto(v);
    if (e) setF((x) => ({ ...x, efTipo: e.tipo, efValor: 'valor' in e ? e.valor : 0 }));
  };

  const lista = (filas ?? []).filter((c) => filtro === 'todas' || c.tipo === filtro);
  return (
    <section className="space-y-4">
      {error ? <Aviso tipo="error">{error}</Aviso> : null}
      {ok ? <Aviso tipo="ok">{ok}</Aviso> : null}
      <div className="card space-y-3 p-4">
        <h2 className="font-black">{f.id ? tr('Editar carta', 'Edit card') : tr('Nueva carta', 'New card')}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo etiqueta={tr('Tipo', 'Type')}>
            <select className="input" value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value as Fila['tipo'] })}>
              <option value="mensaje">{tr('Mensaje de Texto', 'Text Message')}</option>
              <option value="correo">{tr('Correo', 'Email')}</option>
            </select>
          </Campo>
          <Campo etiqueta={tr('Categoría', 'Category')}>
            <select className="input" value={f.categoria} onChange={(e) => setF({ ...f, categoria: e.target.value as Fila['categoria'] })}>
              <option value="castigo">{tr('Castigo/Sanción', 'Penalty')}</option>
              <option value="recompensa">{tr('Recompensa', 'Reward')}</option>
              <option value="tip">{tr('Recomendación/Tip', 'Tip')}</option>
              <option value="pregunta">{tr('Pregunta sorpresa', 'Surprise question')}</option>
            </select>
          </Campo>
          <Campo etiqueta={tr('Título', 'Title')}>
            <input className="input" maxLength={80} value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} />
          </Campo>
          <Campo etiqueta={tr('Efecto exacto (texto rápido)', 'Exact effect (quick text)')} ayuda="+100 AnCoins · -50 AnCoins · +80 XP · Ir al SAT · Avanzar 2 casillas · consejo">
            <input className="input" value={textoEf} onChange={(e) => parsear(e.target.value)} placeholder="+100 AnCoins" />
          </Campo>
          <Campo etiqueta={tr('Efecto', 'Effect')}>
            <select className="input" value={f.efTipo} onChange={(e) => setF({ ...f, efTipo: e.target.value as Efecto['tipo'] })}>
              <option value="consejo">{tr('Solo consejo', 'Tip only')}</option>
              <option value="ancoins">AnCoins ±</option>
              <option value="xp">XP ±</option>
              <option value="ir_sat">{tr('Ir al SAT', 'Go to SAT')}</option>
              <option value="avanzar">{tr('Avanzar casillas', 'Advance squares')}</option>
              <option value="pregunta">{tr('Pregunta sorpresa (bono AnCoins)', 'Surprise question (AnCoins bonus)')}</option>
            </select>
          </Campo>
          {needsValor ? (
            <Campo etiqueta={tr('Valor', 'Value')}>
              <input className="input" type="number" value={f.efValor} onChange={(e) => setF({ ...f, efValor: parseInt(e.target.value, 10) || 0 })} />
            </Campo>
          ) : null}
        </div>
        <Campo etiqueta={tr('Texto', 'Text')}>
          <textarea className="input min-h-[80px]" maxLength={400} value={f.texto} onChange={(e) => setF({ ...f, texto: e.target.value })} />
        </Campo>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={f.activa} onChange={(e) => setF({ ...f, activa: e.target.checked })} />
          {tr('Activa', 'Active')}
        </label>
        <div className="flex flex-wrap items-start gap-4">
          <div className="flex gap-2">
            <button type="button" className="btn btn-primary" disabled={ocupado || !f.titulo.trim() || !f.texto.trim()} onClick={guardar}>
              {tr('Guardar', 'Save')}
            </button>
            {f.id ? (
              <button type="button" className="btn btn-ghost" onClick={() => setF(VACIA)}>
                {tr('Cancelar', 'Cancel')}
              </button>
            ) : null}
          </div>
          <div className="w-full max-w-xs">
            <p className="mb-1 text-xs font-bold uppercase text-muted">{tr('Vista previa', 'Preview')}</p>
            <TarjetaCarta carta={{ tipo: f.tipo, categoria: f.categoria, titulo: f.titulo || '—', texto: f.texto || '—', efecto: efecto() }} />
          </div>
        </div>
      </div>
      <div className="flex gap-1">
        {(['todas', 'mensaje', 'correo'] as const).map((k) => (
          <button key={k} type="button" className={`chip ${filtro === k ? 'font-black text-accent' : ''}`} onClick={() => setFiltro(k)}>
            {k === 'todas' ? tr('Todas', 'All') : k === 'mensaje' ? tr('Mensajes', 'Messages') : tr('Correos', 'Emails')}
          </button>
        ))}
      </div>
      {filas && lista.length === 0 ? <Vacio>{tr('Sin cartas', 'No cards')}</Vacio> : null}
      <ul className="space-y-2">
        {lista.map((c) => (
          <li key={c.id} className="card flex flex-wrap items-center gap-2 p-3" style={{ opacity: c.activa ? 1 : 0.55 }}>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-black">
                {c.tipo === 'mensaje' ? '💬' : '✉️'} {c.titulo}
              </p>
              <p className="truncate text-xs text-muted">
                {c.categoria} · {efectoATexto(normalizarEfecto(c.efecto), 'es')} · {c.texto}
              </p>
            </div>
            <button type="button" className="btn btn-ghost !px-2" onClick={() => alternar(c)} aria-label={c.activa ? tr('Pausar', 'Pause') : tr('Activar', 'Activate')}>
              {c.activa ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
            </button>
            <button type="button" className="btn btn-ghost !px-2" onClick={() => editar(c)} aria-label={tr('Editar', 'Edit')}>
              <Pencil size={15} aria-hidden="true" />
            </button>
            <button type="button" className="btn btn-ghost !px-2 !text-red-400" onClick={() => eliminar(c)} aria-label={tr('Eliminar', 'Delete')}>
              <Trash2 size={15} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
