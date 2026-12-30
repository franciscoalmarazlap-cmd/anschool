'use client';

import Link from 'next/link';
import { BookOpenCheck, Globe2, Gamepad2, ShieldCheck, Swords, Trophy, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import { useApp } from '@/lib/appContext';
import { useAuth } from '@/lib/authContext';
import { pick } from '@/lib/i18n';

interface Tile {
  href: string;
  icon: ReactNode;
  es: string;
  en: string;
  descEs: string;
  descEn: string;
  needsAccount?: boolean;
  adminOnly?: boolean;
}

const TILES: Tile[] = [
  { href: '/desafios', icon: <Swords size={22} />, es: 'Desafíos y carrera', en: 'Challenges and race', descEs: 'Minijuegos y carrera contra CPU, con o sin internet.', descEn: 'Mini-games and CPU race, online or offline.' },
  { href: '/juegos', icon: <Gamepad2 size={22} />, es: 'Salas de juego', en: 'Game rooms', descEs: 'Trivia, Serpientes y Escaleras y Carrera por equipos.', descEn: 'Trivia, Snakes and Ladders and team Race.', needsAccount: true },
  { href: '/turista', icon: <Globe2 size={22} />, es: 'Global Tech Tour', en: 'Global Tech Tour', descEs: 'Construye tu empresa y conquista el mundo.', descEn: 'Build your company and conquer the world.', needsAccount: true },
  { href: '/practicas', icon: <BookOpenCheck size={22} />, es: 'Prácticas', en: 'Practices', descEs: 'Prácticas de estudio y de proyecto de tus cursos.', descEn: 'Study and project practices for your courses.', needsAccount: true },
  { href: '/torneo', icon: <Trophy size={22} />, es: 'Torneo de la semana', en: 'Weekly tournament', descEs: 'Ranking semanal y premios.', descEn: 'Weekly ranking and prizes.', needsAccount: true },
  { href: '/perfil', icon: <UserRound size={22} />, es: 'Mi perfil', en: 'My profile', descEs: 'Cuenta, idioma, IA propia y Almaraz Academy.', descEn: 'Account, language, own AI and Almaraz Academy.' },
  { href: '/admin', icon: <ShieldCheck size={22} />, es: 'Administración', en: 'Admin', descEs: 'Prácticas, banco, salas, torneo y cartas.', descEn: 'Practices, bank, rooms, tournament and cards.', adminOnly: true }
];

export default function LaboratorioPage() {
  const { lang } = useApp();
  const { configured, user, isAdmin } = useAuth();
  const visible = TILES.filter((t) => !t.adminOnly || isAdmin);

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <header className="anim-fade-up">
        <h1 className="text-2xl font-black tracking-tight">{pick(lang, { es: 'Laboratorio', en: 'Lab' })}</h1>
        <p className="text-sm text-muted">
          {pick(lang, {
            es: 'Actividades, juegos y prácticas de cualquier materia.',
            en: 'Activities, games and practices for any subject.'
          })}
        </p>
        {configured && !user && (
          <p className="mt-2 rounded-xl border border-line bg-card-2 px-3 py-2 text-xs text-muted">
            {pick(lang, {
              es: 'Inicia sesión para usar salas, prácticas, torneo y Global Tech Tour.',
              en: 'Sign in to use rooms, practices, tournament and Global Tech Tour.'
            })}{' '}
            <Link href="/entrar" className="font-bold text-accent underline">
              {pick(lang, { es: 'Entrar', en: 'Sign in' })}
            </Link>
          </p>
        )}
        {!configured && (
          <p className="mt-2 rounded-xl border border-line bg-card-2 px-3 py-2 text-xs text-muted">
            {pick(lang, {
              es: 'Las cuentas y las salas en línea necesitan Supabase configurado. Los desafíos locales funcionan sin él.',
              en: 'Accounts and online rooms need Supabase configured. Local challenges work without it.'
            })}
          </p>
        )}
      </header>
      <div className="grid gap-3 sm:grid-cols-2">
        {visible.map((tile) => {
          const locked = tile.needsAccount === true && (!configured || !user);
          return (
            <Link key={tile.href} href={tile.href} className={`card flex items-start gap-3 p-4 transition-transform hover:-translate-y-0.5 ${locked ? 'opacity-70' : ''}`}>
              <span style={{ color: 'var(--accent)' }} aria-hidden="true">
                {tile.icon}
              </span>
              <span className="min-w-0">
                <span className="block text-base font-extrabold">{pick(lang, { es: tile.es, en: tile.en })}</span>
                <span className="block text-xs text-muted">{pick(lang, { es: tile.descEs, en: tile.descEn })}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
