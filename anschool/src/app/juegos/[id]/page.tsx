'use client';

import { useParams } from 'next/navigation';
import SalaJuego from '@/components/juegos/SalaJuego';

export default function Page() {
  const params = useParams() as { id?: string };
  return <SalaJuego clave={String(params.id ?? '')} />;
}
