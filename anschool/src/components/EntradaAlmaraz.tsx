'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/appContext';
import { useAuth } from '@/lib/authContext';
import { apiFetch } from '@/lib/api';
import { parseEntrada, practicaPath, stripEntradaParams, type Entrada } from '@/lib/almaraz';
import { pick } from '@/lib/i18n';

const ENTRADA_KEY = 'anschool-entrada';

function leerGuardada(): Entrada | null {
  try {
    const raw = window.localStorage.getItem(ENTRADA_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Entrada>;
    return {
      curso: typeof parsed.curso === 'string' ? parsed.curso : '',
      tema: typeof parsed.tema === 'string' ? parsed.tema : '',
      practica: typeof parsed.practica === 'string' ? parsed.practica : '',
      id_alumno: typeof parsed.id_alumno === 'string' ? parsed.id_alumno : '',
      gen: typeof parsed.gen === 'string' ? parsed.gen : '',
      sig: typeof parsed.sig === 'string' ? parsed.sig : ''
    };
  } catch {
    return null;
  }
}

function guardar(entrada: Entrada): void {
  try {
    window.localStorage.setItem(ENTRADA_KEY, JSON.stringify(entrada));
  } catch {
    return;
  }
}

export default function EntradaAlmaraz() {
  const router = useRouter();
  const { lang, notify } = useApp();
  const { user, loading } = useAuth();
  const enCurso = useRef(false);

  useEffect(() => {
    const entrada = parseEntrada(window.location.search);
    if (!entrada) return;
    guardar(entrada);
    const resto = stripEntradaParams(window.location.search);
    window.history.replaceState(null, '', `${window.location.pathname}${resto}${window.location.hash}`);
    if (entrada.practica) router.push(practicaPath(entrada.practica));
  }, [router]);

  useEffect(() => {
    if (loading || !user || enCurso.current) return;
    const entrada = leerGuardada();
    if (!entrada || !entrada.id_alumno || !entrada.sig) return;
    enCurso.current = true;
    void (async () => {
      const r = await apiFetch('/api/vinculacion', {
        method: 'POST',
        body: { id_almaraz: entrada.id_alumno, curso: entrada.curso, generacion: entrada.gen, token: entrada.sig }
      });
      if (r.ok) {
        notify(pick(lang, { es: 'Cuenta vinculada con Almaraz Academy', en: 'Account linked with Almaraz Academy' }));
      }
      if (r.ok || (r.status >= 400 && r.status < 500 && r.status !== 401 && r.status !== 429)) {
        guardar({ ...entrada, sig: '' });
      }
      enCurso.current = false;
    })();
  }, [loading, user, lang, notify]);

  return null;
}
