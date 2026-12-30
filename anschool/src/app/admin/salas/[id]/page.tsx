'use client';

import { useParams } from 'next/navigation';
import AdminSalaPanel from '@/components/juegos/AdminSalaPanel';

export default function Page() {
  const params = useParams() as { id?: string };
  return <AdminSalaPanel id={String(params.id ?? '')} />;
}
