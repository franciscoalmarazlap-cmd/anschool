'use client';

import { useParams } from 'next/navigation';
import Partida from '@/components/turista/Partida';

export default function Page() {
  const params = useParams() as { id?: string };
  return <Partida id={params.id ?? ''} />;
}
