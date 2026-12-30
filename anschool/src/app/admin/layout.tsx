'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import AdminGate from '@/components/admin/AdminGate';
import { useTr } from '@/components/admin/ui';

const SECCIONES: Array<{ href: string; es: string; en: string }> = [
  { href: '/admin/practicas', es: 'Prácticas', en: 'Practices' },
  { href: '/admin/banco', es: 'Banco', en: 'Bank' },
  { href: '/admin/alumnos', es: 'Alumnos', en: 'Students' },
  { href: '/admin/seguimiento', es: 'Seguimiento', en: 'Tracking' },
  { href: '/admin/torneo', es: 'Torneo', en: 'Tournament' },
  { href: '/admin/enlaces', es: 'Enlaces', en: 'Links' },
  { href: '/admin/salas', es: 'Salas', en: 'Rooms' },
  { href: '/admin/turista', es: 'Global Tech Tour', en: 'Global Tech Tour' }
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const tr = useTr();
  const pathname = usePathname();
  return (
    <AdminGate>
      <div className="mx-auto max-w-5xl space-y-4">
        <nav aria-label="Admin" className="flex gap-1.5 overflow-x-auto pb-1">
          <Link href="/admin" aria-current={pathname === '/admin' ? 'page' : undefined} className={`chip whitespace-nowrap ${pathname === '/admin' ? 'font-black text-accent' : ''}`}>
            {tr('Panel', 'Panel')}
          </Link>
          {SECCIONES.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              aria-current={pathname.startsWith(s.href) ? 'page' : undefined}
              className={`chip whitespace-nowrap ${pathname.startsWith(s.href) ? 'font-black text-accent' : ''}`}
            >
              {tr(s.es, s.en)}
            </Link>
          ))}
        </nav>
        {children}
      </div>
    </AdminGate>
  );
}
