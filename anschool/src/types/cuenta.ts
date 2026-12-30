import type { Lang } from '@/types/anschool';

export type Rol = 'alumno' | 'admin';

export interface Perfil {
  id: string;
  nombre: string;
  email: string;
  idioma: Lang;
  mayor_de_edad: boolean;
  acepto_terminos: boolean;
  rol: Rol;
  id_alumno: string | null;
  avatar: string;
  genero: string;
  nivel: string;
  creado_en: string;
}

export interface SessionUser {
  id: string;
  email: string;
}

export interface StoredSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: SessionUser;
}

export interface Vinculacion {
  user_id: string;
  id_almaraz: string;
  curso: string;
  generacion: string;
  estado: 'pendiente' | 'vinculado';
  vinculado_en: string | null;
}
