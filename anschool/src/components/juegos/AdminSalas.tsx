'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Aviso, Campo, Vacio, useTr } from '@/components/admin/ui';
import type { Juego, Modo, ReglaDado, Fallo } from '@/modules/multi/types';
import { JUEGO_ICONO, nombreJuego, nombreModo, type SalaPub } from './tipos';

interface SalaAdmin extends SalaPub {
  preguntas_disponibles: number;
}

export default function AdminSalas() {
  const tr = useTr();
  const [salas, setSalas] = useState<SalaAdmin[]>([]);
  const [cursos, setCursos] = useState<string[]>([]);
  const [temas, setTemas] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [nombre, setNombre] = useState('');
  const [juego, setJuego] = useState<Juego>('serpientes');
  const [curso, setCurso] = useState('');
  const [tema, setTema] = useState('');
  const [modo, setModo] = useState<Modo>('individual');
  const [maxP, setMaxP] = useState(6);
  const [tamano, setTamano] = useState(3);
  const [regla, setRegla] = useState<ReglaDado>('equilibrado');
  const [fallo, setFallo] = useState<Fallo>('no_avanza');
  const [durPreg, setDurPreg] = useState(20);
  const [numPreg, setNumPreg] = useState(10);
  const [durMin, setDurMin] = useState(10);
  const [elegir, setElegir] = useState(true);

  const cargar = useCallback(async () => {
    const r = await apiFetch<{ salas: SalaAdmin[] }>('/api/admin/salas');
    if (r.ok && r.data) setSalas(r.data.salas);
    else setError(r.error);
  }, []);

  useEffect(() => {
    void cargar();
    void apiFetch<{ cursos: string[]; temas: string[] }>('/api/admin/preguntas').then((r) => {
      if (r.ok && r.data) {
        setCursos(r.data.cursos);
        setTemas(r.data.temas);
      }
    });
    const id = setInterval(() => {
      if (!document.hidden) void cargar();
    }, 5000);
    return () => clearInterval(id);
  }, [cargar]);

  const crear = async () => {
    setOcupado(true);
    setError('');
    setAviso('');
    const config: Record<string, unknown> = { elegir_equipo: elegir };
    if (juego === 'serpientes') {
      config.regla_dado = regla;
      config.fallo = fallo;
    }
    if (juego === 'trivia') {
      config.duracion_pregunta_s = durPreg;
      config.num_preguntas = numPreg;
    }
    if (juego === 'carrera') {
      config.fallo = fallo;
      config.duracion_min = durMin;
    }
    const r = await apiFetch<{ sin_preguntas: boolean }>('/api/admin/salas', {
      body: {
        nombre: nombre.trim() || `${nombreJuego(juego, tr)} ${curso}`,
        juego,
        curso: curso.trim(),
        tema: tema.trim(),
        modo,
        max_participantes: maxP,
        tamano_equipo: modo === 'equipos' ? tamano : modo === 'parejas' ? 2 : 1,
        config
      }
    });
    setOcupado(false);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setNombre('');
    if (r.data?.sin_preguntas)
      setAviso(
        tr(
          'Sala creada, pero el banco no tiene preguntas para ese curso/tema. Agrégalas en Banco antes de iniciar.',
          'Room created, but the bank has no questions for that course/topic. Add some in Bank before starting.'
        )
      );
    await cargar();
  };

  const borrar = async (id: string) => {
    const r = await apiFetch(`/api/admin/salas?id=${id}`, { method: 'DELETE' });
    if (!r.ok) setError(r.error);
    await cargar();
  };

  const num = (v: string, min: number, max: number) => Math.min(max, Math.max(min, parseInt(v, 10) || min));

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-black">{tr('Salas de juego', 'Game rooms')}</h1>
      <section className="card space-y-3 p-4">
        <h2 className="font-black">{tr('Nueva sala', 'New room')}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo etiqueta={tr('Nombre', 'Name')}>
            <input className="input w-full" value={nombre} maxLength={80} onChange={(e) => setNombre(e.target.value)} />
          </Campo>
          <Campo etiqueta={tr('Juego', 'Game')}>
            <select className="input w-full" value={juego} onChange={(e) => setJuego(e.target.value as Juego)}>
              {(['serpientes', 'trivia', 'carrera'] as Juego[]).map((j) => (
                <option key={j} value={j}>
                  {JUEGO_ICONO[j]} {nombreJuego(j, tr)}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta={tr('Curso', 'Course')}>
            <input className="input w-full" list="dl-cursos" value={curso} maxLength={80} onChange={(e) => setCurso(e.target.value)} />
            <datalist id="dl-cursos">
              {cursos.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Campo>
          <Campo etiqueta={tr('Tema (opcional)', 'Topic (optional)')}>
            <input className="input w-full" list="dl-temas" value={tema} maxLength={80} onChange={(e) => setTema(e.target.value)} />
            <datalist id="dl-temas">
              {temas.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Campo>
          <Campo etiqueta={tr('Modo', 'Mode')}>
            <select className="input w-full" value={modo} onChange={(e) => setModo(e.target.value as Modo)}>
              {(['individual', 'parejas', 'equipos'] as Modo[]).map((m) => (
                <option key={m} value={m}>
                  {nombreModo(m, tr)}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta={tr('Máx. participantes (1–12)', 'Max participants (1–12)')}>
            <input className="input w-full" type="number" min={1} max={12} value={maxP} onChange={(e) => setMaxP(num(e.target.value, 1, 12))} />
          </Campo>
          {modo === 'equipos' ? (
            <Campo etiqueta={tr('Tamaño de equipo (2–6)', 'Team size (2–6)')}>
              <input className="input w-full" type="number" min={2} max={6} value={tamano} onChange={(e) => setTamano(num(e.target.value, 2, 6))} />
            </Campo>
          ) : null}
          {juego === 'serpientes' ? (
            <Campo etiqueta={tr('Regla del dado', 'Dice rule')} ayuda={tr('Equilibrado: 1-2 fácil, 3-4 media, 5-6 difícil. Inverso: al revés.', 'Balanced: 1-2 easy, 3-4 medium, 5-6 hard. Inverse: the opposite.')}>
              <select className="input w-full" value={regla} onChange={(e) => setRegla(e.target.value as ReglaDado)}>
                <option value="equilibrado">{tr('Equilibrado', 'Balanced')}</option>
                <option value="inverso">{tr('Inverso', 'Inverse')}</option>
              </select>
            </Campo>
          ) : null}
          {juego !== 'trivia' ? (
            <Campo etiqueta={tr('Al fallar', 'On a miss')}>
              <select className="input w-full" value={fallo} onChange={(e) => setFallo(e.target.value as Fallo)}>
                <option value="no_avanza">{tr('No avanza', 'Does not advance')}</option>
                <option value="retrocede">{tr('Retrocede', 'Moves back')}</option>
              </select>
            </Campo>
          ) : null}
          {juego === 'trivia' ? (
            <>
              <Campo etiqueta={tr('Segundos por pregunta (5–120)', 'Seconds per question (5–120)')}>
                <input className="input w-full" type="number" min={5} max={120} value={durPreg} onChange={(e) => setDurPreg(num(e.target.value, 5, 120))} />
              </Campo>
              <Campo etiqueta={tr('Número de preguntas (3–30)', 'Number of questions (3–30)')}>
                <input className="input w-full" type="number" min={3} max={30} value={numPreg} onChange={(e) => setNumPreg(num(e.target.value, 3, 30))} />
              </Campo>
            </>
          ) : null}
          {juego === 'carrera' ? (
            <Campo etiqueta={tr('Duración en minutos (0 = sin límite)', 'Duration in minutes (0 = no limit)')}>
              <input className="input w-full" type="number" min={0} max={60} value={durMin} onChange={(e) => setDurMin(num(e.target.value, 0, 60))} />
            </Campo>
          ) : null}
          {modo !== 'individual' ? (
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={elegir} onChange={(e) => setElegir(e.target.checked)} />
              {tr('Que los alumnos elijan su equipo', 'Let students pick their team')}
            </label>
          ) : null}
        </div>
        {error ? <Aviso tipo="error">{error}</Aviso> : null}
        {aviso ? <Aviso tipo="info">{aviso}</Aviso> : null}
        <button type="button" disabled={ocupado || !curso.trim()} onClick={() => void crear()} className="btn btn-primary">
          <Plus size={16} aria-hidden="true" />
          {tr('Crear sala', 'Create room')}
        </button>
        {cursos.length === 0 ? <Aviso tipo="info">{tr('El banco de preguntas está vacío: crea preguntas en Banco.', 'The question bank is empty: create questions in Bank.')}</Aviso> : null}
      </section>
      {salas.length === 0 ? (
        <Vacio>{tr('Aún no hay salas.', 'No rooms yet.')}</Vacio>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {salas.map((s) => (
            <li key={s.id} className="card space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-black">
                    {JUEGO_ICONO[s.juego]} {s.nombre}
                  </h3>
                  <p className="text-xs text-muted">
                    {nombreJuego(s.juego, tr)} · {nombreModo(s.modo, tr)} · {s.curso}
                    {s.tema ? ` / ${s.tema}` : ''}
                  </p>
                </div>
                <span className="chip font-mono">{s.codigo}</span>
              </div>
              <p className="text-sm font-bold">
                {s.participantes.length}/{s.max_participantes} · {s.estado === 'espera' ? tr('En espera', 'Waiting') : s.estado === 'en_juego' ? tr('En juego', 'Playing') : tr('Terminada', 'Finished')}
              </p>
              {s.preguntas_disponibles === 0 ? <Aviso tipo="error">{tr('Sin preguntas en el banco para este curso/tema.', 'No questions in the bank for this course/topic.')}</Aviso> : null}
              <div className="flex gap-2">
                <Link href={`/admin/salas/${s.id}`} className="btn btn-primary flex-1">
                  {tr('Abrir', 'Open')}
                </Link>
                <button type="button" onClick={() => void borrar(s.id)} className="btn btn-ghost" aria-label={tr('Eliminar', 'Delete')}>
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
