'use client';

import Link from 'next/link';
import { BookOpen, ClipboardList, Globe, Link2, Swords, TrendingUp, Trophy, Users } from 'lucide-react';
import { useTr } from '@/components/admin/ui';

export default function AdminHome() {
  const tr = useTr();
  const tarjetas = [
    { href: '/admin/practicas', icono: ClipboardList, t: tr('Prácticas', 'Practices'), d: tr('Crea prácticas de estudio y de proyecto y copia su enlace de vinculación.', 'Create study and project practices and copy their linking URL.') },
    { href: '/admin/banco', icono: BookOpen, t: tr('Banco de preguntas', 'Question bank'), d: tr('Preguntas por curso, tema y dificultad. Importa JSON.', 'Questions by course, topic and difficulty. Import JSON.') },
    { href: '/admin/alumnos', icono: Users, t: tr('Alumnos y conectados', 'Students and online'), d: tr('Quién está inscrito y quién está conectado ahora.', 'Who is enrolled and who is online now.') },
    { href: '/admin/seguimiento', icono: TrendingUp, t: tr('Seguimiento', 'Tracking'), d: tr('Estados, puntajes, proyectos y revisión con retroalimentación.', 'Statuses, scores, projects and review with feedback.') },
    { href: '/admin/torneo', icono: Trophy, t: tr('Recompensas y torneo', 'Rewards and tournament'), d: tr('Ligas semanales, premios 1.º/2.º/3.º y cierre de semana.', 'Weekly leagues, 1st/2nd/3rd prizes and closing the week.') },
    { href: '/admin/enlaces', icono: Link2, t: tr('Enlaces', 'Links'), d: tr('Genera enlaces firmados para vincular alumnos de Almaraz Academy.', 'Generate signed links to link Almaraz Academy students.') },
    { href: '/admin/salas', icono: Swords, t: tr('Salas de juego', 'Game rooms'), d: tr('Carrera, trivia y serpientes y escaleras, en equipos.', 'Race, trivia and snakes and ladders, in teams.') },
    { href: '/admin/turista', icono: Globe, t: tr('Turista Mundial', 'World Tourist'), d: tr('Cartas, subastas y configuración de Global Tech Tour.', 'Cards, auctions and Global Tech Tour settings.') }
  ];
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-black tracking-tight">{tr('Panel de administración', 'Administration panel')}</h1>
        <p className="text-sm text-muted">{tr('Prácticas, juegos y recompensas del laboratorio.', 'Practices, games and rewards of the lab.')}</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tarjetas.map((c) => {
          const Icono = c.icono;
          return (
            <Link key={c.href} href={c.href} className="card block space-y-2 p-4 transition-transform hover:-translate-y-0.5">
              <Icono size={22} className="text-accent" aria-hidden="true" />
              <h2 className="font-black">{c.t}</h2>
              <p className="text-sm text-muted">{c.d}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
