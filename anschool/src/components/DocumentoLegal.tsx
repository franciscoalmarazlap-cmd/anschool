'use client';

import Link from 'next/link';
import { useApp } from '@/lib/appContext';
import { pick } from '@/lib/i18n';

export interface SeccionLegal {
  titulo: string;
  parrafos?: string[];
  items?: string[];
}

interface DocumentoLegalProps {
  titulo: { es: string; en: string };
  secciones: { es: SeccionLegal[]; en: SeccionLegal[] };
  otro: { href: string; es: string; en: string };
}

export default function DocumentoLegal({ titulo, secciones, otro }: DocumentoLegalProps) {
  const { lang } = useApp();
  const lista = pick(lang, secciones);
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <article className="card anim-fade-up space-y-4 p-4 sm:p-6">
        <h1 className="text-xl font-black tracking-tight">{pick(lang, titulo)}</h1>
        <p role="note" className="rounded-xl border border-line bg-card-2 px-3 py-2 text-xs font-bold" style={{ color: 'var(--danger)' }}>
          {pick(lang, {
            es: 'PLANTILLA — documento de ejemplo que debe ser revisado y adaptado por un abogado antes de su publicación. Los textos entre corchetes deben sustituirse por los datos reales.',
            en: 'TEMPLATE — sample document that must be reviewed and adapted by a lawyer before publication. Text in square brackets must be replaced with real data.'
          })}
        </p>
        {lista.map((s) => (
          <section key={s.titulo} className="space-y-1.5">
            <h2 className="text-sm font-extrabold">{s.titulo}</h2>
            {s.parrafos?.map((p) => (
              <p key={p} className="text-sm text-muted">
                {p}
              </p>
            ))}
            {s.items ? (
              <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
                {s.items.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
        <div className="flex flex-wrap gap-2 border-t border-line pt-3">
          <Link href={otro.href} className="btn btn-ghost !min-h-10">
            {pick(lang, { es: otro.es, en: otro.en })}
          </Link>
          <Link href="/" className="btn btn-ghost !min-h-10">
            {pick(lang, { es: 'Volver al inicio', en: 'Back to home' })}
          </Link>
        </div>
      </article>
    </div>
  );
}
