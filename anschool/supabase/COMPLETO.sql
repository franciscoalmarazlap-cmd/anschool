create extension if not exists pgcrypto;

create table if not exists public.perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null default '',
  email text not null default '',
  idioma text not null default 'es' check (idioma in ('es','en')),
  mayor_de_edad boolean not null default false,
  acepto_terminos boolean not null default false,
  acepto_terminos_en timestamptz,
  rol text not null default 'alumno' check (rol in ('alumno','admin')),
  id_alumno text unique,
  avatar text not null default '🦊',
  genero text not null default 'neutro',
  nivel text not null default 'secundaria',
  creado_en timestamptz not null default now()
);

create or replace function public.generar_id_alumno() returns text
language plpgsql as $$
declare
  nuevo text;
begin
  loop
    nuevo := 'An_' || lpad((floor(random() * 100000))::int::text, 5, '0');
    exit when not exists (select 1 from public.perfiles where id_alumno = nuevo);
  end loop;
  return nuevo;
end;
$$;

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfiles where id = auth.uid() and rol = 'admin');
$$;

create or replace function public.crear_perfil_nuevo() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfiles (id, nombre, email, idioma, mayor_de_edad, acepto_terminos, acepto_terminos_en, id_alumno, rol)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nombre', ''),
    coalesce(new.email, ''),
    case when new.raw_user_meta_data->>'idioma' = 'en' then 'en' else 'es' end,
    coalesce((new.raw_user_meta_data->>'mayor_de_edad')::boolean, false),
    coalesce((new.raw_user_meta_data->>'acepto_terminos')::boolean, false),
    case when coalesce((new.raw_user_meta_data->>'acepto_terminos')::boolean, false) then now() else null end,
    public.generar_id_alumno(),
    case when lower(coalesce(new.email, '')) = 'anahi2820ann@gmail.com' and new.email_confirmed_at is not null then 'admin' else 'alumno' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create or replace function public.promover_admin_confirmado() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is not null and lower(coalesce(new.email, '')) = 'anahi2820ann@gmail.com' then
    update public.perfiles set rol = 'admin' where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists al_confirmar_usuario on auth.users;
create trigger al_confirmar_usuario after update of email_confirmed_at on auth.users
for each row execute function public.promover_admin_confirmado();

drop trigger if exists al_crear_usuario on auth.users;
create trigger al_crear_usuario after insert on auth.users
for each row execute function public.crear_perfil_nuevo();

create or replace function public.proteger_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.es_admin() then
    new.rol := old.rol;
    new.id_alumno := old.id_alumno;
    new.email := old.email;
    new.id := old.id;
  end if;
  return new;
end;
$$;

drop trigger if exists al_actualizar_perfil on public.perfiles;
create trigger al_actualizar_perfil before update on public.perfiles
for each row execute function public.proteger_perfil();

create table if not exists public.configuracion_ia_usuario (
  user_id uuid primary key references auth.users(id) on delete cascade,
  modo text not null default 'gratis' check (modo in ('gratis','propia')),
  proveedor text,
  modelo text,
  actualizado_en timestamptz not null default now()
);

create table if not exists public.practicas (
  id uuid primary key default gen_random_uuid(),
  codigo_practica text not null unique,
  titulo text not null,
  materia text not null default '',
  tipo text not null check (tipo in ('estudio','proyecto')),
  instrucciones text not null default '',
  calificacion_minima numeric(4,2) not null default 7.5 check (calificacion_minima between 0 and 10),
  estado text not null default 'activa' check (estado in ('activa','pausada')),
  rubrica jsonb not null default '[]'::jsonb,
  juego text,
  curso text not null default '',
  tema text not null default '',
  creado_por uuid references auth.users(id) on delete set null,
  creado_en timestamptz not null default now()
);

create table if not exists public.banco_preguntas (
  id uuid primary key default gen_random_uuid(),
  curso text not null,
  tema text not null default '',
  dificultad text not null check (dificultad in ('facil','media','dificil')),
  enunciado text not null,
  opciones jsonb not null,
  correcta int not null check (correcta >= 0),
  explicacion text not null default '',
  activa boolean not null default true,
  creado_por uuid references auth.users(id) on delete set null,
  creado_en timestamptz not null default now()
);
create index if not exists banco_preguntas_curso_idx on public.banco_preguntas (curso, tema, dificultad);

create table if not exists public.salas_juego (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  nombre text not null,
  juego text not null check (juego in ('carrera','trivia','serpientes','turista')),
  curso text not null default '',
  tema text not null default '',
  modo text not null default 'individual' check (modo in ('individual','parejas','equipos')),
  max_participantes int not null default 4 check (max_participantes between 1 and 12),
  tamano_equipo int not null default 1 check (tamano_equipo between 1 and 6),
  config jsonb not null default '{}'::jsonb,
  estado text not null default 'espera' check (estado in ('espera','en_juego','terminada')),
  estado_juego jsonb not null default '{}'::jsonb,
  version int not null default 0,
  participantes jsonb not null default '[]'::jsonb,
  creada_por uuid references auth.users(id) on delete set null,
  creada_en timestamptz not null default now(),
  actualizada_en timestamptz not null default now()
);

create table if not exists public.salas_secretos (
  sala_id uuid primary key references public.salas_juego(id) on delete cascade,
  datos jsonb not null default '{}'::jsonb
);

create table if not exists public.entregas_practicas (
  id uuid primary key default gen_random_uuid(),
  practica_id uuid not null references public.practicas(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  estado text not null default 'en_progreso' check (estado in ('en_progreso','enviado','en_revision','aprobado','reprobado')),
  calificacion numeric(4,2) check (calificacion between 0 and 10),
  enlace text not null default '',
  texto text not null default '',
  retroalimentacion text not null default '',
  puntaje_juego numeric not null default 0,
  actualizado_en timestamptz not null default now(),
  unique (practica_id, user_id)
);

create table if not exists public.vinculaciones_almaraz (
  user_id uuid primary key references auth.users(id) on delete cascade,
  id_almaraz text not null default '',
  curso text not null default '',
  generacion text not null default '',
  estado text not null default 'pendiente' check (estado in ('pendiente','vinculado')),
  vinculado_en timestamptz
);

create table if not exists public.ligas_semanales (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  modo text not null default 'puntos' check (modo in ('puntos','duelo','jefe')),
  inicia timestamptz not null,
  termina timestamptz not null,
  estado text not null default 'activa' check (estado in ('activa','cerrada')),
  config jsonb not null default '{}'::jsonb,
  creada_en timestamptz not null default now()
);

create table if not exists public.ligas_puntos (
  liga_id uuid not null references public.ligas_semanales(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  puntos numeric not null default 0,
  actualizado_en timestamptz not null default now(),
  primary key (liga_id, user_id)
);

create table if not exists public.recompensas (
  id uuid primary key default gen_random_uuid(),
  liga_id uuid references public.ligas_semanales(id) on delete cascade,
  puesto int not null default 1,
  puntaje_minimo numeric,
  tipo text not null check (tipo in ('cupon','beca','personalizada')),
  descripcion text not null default '',
  valor text not null default '',
  codigo text,
  user_id uuid references auth.users(id) on delete set null,
  id_alumno text,
  estado text not null default 'definida' check (estado in ('definida','pendiente','aprobada','sincronizada')),
  creada_en timestamptz not null default now()
);

create table if not exists public.presencia (
  user_id uuid primary key references auth.users(id) on delete cascade,
  visto_en timestamptz not null default now()
);

create table if not exists public.turista_partidas (
  id uuid primary key default gen_random_uuid(),
  sala_id uuid references public.salas_juego(id) on delete set null,
  nombre text not null,
  estado text not null default 'espera' check (estado in ('espera','en_juego','terminada')),
  config jsonb not null default '{}'::jsonb,
  estado_juego jsonb not null default '{}'::jsonb,
  version int not null default 0,
  inicia timestamptz,
  termina timestamptz,
  archivada boolean not null default false,
  creada_en timestamptz not null default now()
);

create table if not exists public.turista_empresas (
  id uuid primary key default gen_random_uuid(),
  partida_id uuid not null references public.turista_partidas(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  nombre text not null,
  forma text not null default 'torre' check (forma in ('rectangular','cuadrada','torre')),
  color text not null default '#10B981',
  ancoins int not null default 500,
  xp int not null default 0,
  posicion int not null default 0,
  vueltas int not null default 0,
  dados int not null default 0,
  en_auditoria boolean not null default false,
  quebrada boolean not null default false,
  unique (partida_id, user_id)
);

create table if not exists public.turista_paises (
  id uuid primary key default gen_random_uuid(),
  partida_id uuid not null references public.turista_partidas(id) on delete cascade,
  casilla int not null,
  codigo_pais text not null,
  empresa_id uuid references public.turista_empresas(id) on delete set null,
  nivel int not null default 0 check (nivel between 0 and 4),
  hipotecado boolean not null default false,
  unique (partida_id, casilla)
);

create table if not exists public.turista_cartas (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('mensaje','correo')),
  categoria text not null check (categoria in ('castigo','recompensa','tip','pregunta')),
  titulo text not null,
  texto text not null,
  efecto jsonb not null default '{"tipo":"consejo"}'::jsonb,
  activa boolean not null default true,
  creada_en timestamptz not null default now()
);

create table if not exists public.turista_alianzas (
  id uuid primary key default gen_random_uuid(),
  partida_id uuid not null references public.turista_partidas(id) on delete cascade,
  empresa_a uuid not null references public.turista_empresas(id) on delete cascade,
  empresa_b uuid not null references public.turista_empresas(id) on delete cascade,
  pct_ganancias numeric not null default 10 check (pct_ganancias between 0 and 100),
  pct_sanciones numeric not null default 10 check (pct_sanciones between 0 and 100),
  estado text not null default 'propuesta' check (estado in ('propuesta','renegociando','activa','rota')),
  turno_de uuid references public.turista_empresas(id) on delete set null,
  creada_en timestamptz not null default now()
);

create table if not exists public.turista_prestamos (
  id uuid primary key default gen_random_uuid(),
  partida_id uuid not null references public.turista_partidas(id) on delete cascade,
  acreedor uuid references public.turista_empresas(id) on delete cascade,
  deudor uuid not null references public.turista_empresas(id) on delete cascade,
  monto int not null check (monto > 0),
  interes numeric not null default 10,
  cuota int not null default 0,
  plazo_vueltas int not null default 3,
  restante int not null default 0,
  estado text not null default 'activo' check (estado in ('propuesto','activo','pagado','incumplido')),
  creado_en timestamptz not null default now()
);

create table if not exists public.turista_racha_diaria (
  user_id uuid not null references auth.users(id) on delete cascade,
  fecha date not null,
  examen_completado boolean not null default false,
  recompensa jsonb,
  primary key (user_id, fecha)
);

alter table public.perfiles enable row level security;
alter table public.configuracion_ia_usuario enable row level security;
alter table public.practicas enable row level security;
alter table public.banco_preguntas enable row level security;
alter table public.salas_juego enable row level security;
alter table public.salas_secretos enable row level security;
alter table public.entregas_practicas enable row level security;
alter table public.vinculaciones_almaraz enable row level security;
alter table public.ligas_semanales enable row level security;
alter table public.ligas_puntos enable row level security;
alter table public.recompensas enable row level security;
alter table public.presencia enable row level security;
alter table public.turista_partidas enable row level security;
alter table public.turista_empresas enable row level security;
alter table public.turista_paises enable row level security;
alter table public.turista_cartas enable row level security;
alter table public.turista_alianzas enable row level security;
alter table public.turista_prestamos enable row level security;
alter table public.turista_racha_diaria enable row level security;

drop policy if exists perfiles_ver on public.perfiles;
create policy perfiles_ver on public.perfiles for select using (id = auth.uid() or public.es_admin());
drop policy if exists perfiles_editar on public.perfiles;
create policy perfiles_editar on public.perfiles for update using (id = auth.uid() or public.es_admin()) with check (id = auth.uid() or public.es_admin());

drop policy if exists ia_ver on public.configuracion_ia_usuario;
create policy ia_ver on public.configuracion_ia_usuario for select using (user_id = auth.uid());
drop policy if exists ia_insertar on public.configuracion_ia_usuario;
create policy ia_insertar on public.configuracion_ia_usuario for insert with check (user_id = auth.uid());
drop policy if exists ia_editar on public.configuracion_ia_usuario;
create policy ia_editar on public.configuracion_ia_usuario for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists ia_borrar on public.configuracion_ia_usuario;
create policy ia_borrar on public.configuracion_ia_usuario for delete using (user_id = auth.uid());

drop policy if exists practicas_ver on public.practicas;
create policy practicas_ver on public.practicas for select using (auth.uid() is not null and (estado = 'activa' or public.es_admin()));
drop policy if exists practicas_admin on public.practicas;
create policy practicas_admin on public.practicas for all using (public.es_admin()) with check (public.es_admin());

drop policy if exists banco_admin on public.banco_preguntas;
create policy banco_admin on public.banco_preguntas for all using (public.es_admin()) with check (public.es_admin());

drop policy if exists salas_ver on public.salas_juego;
create policy salas_ver on public.salas_juego for select using (auth.uid() is not null);
drop policy if exists salas_admin on public.salas_juego;
create policy salas_admin on public.salas_juego for all using (public.es_admin()) with check (public.es_admin());

drop policy if exists secretos_admin on public.salas_secretos;
create policy secretos_admin on public.salas_secretos for all using (public.es_admin()) with check (public.es_admin());

drop policy if exists entregas_ver on public.entregas_practicas;
create policy entregas_ver on public.entregas_practicas for select using (user_id = auth.uid() or public.es_admin());
drop policy if exists entregas_admin on public.entregas_practicas;
create policy entregas_admin on public.entregas_practicas for all using (public.es_admin()) with check (public.es_admin());

drop policy if exists vinc_ver on public.vinculaciones_almaraz;
create policy vinc_ver on public.vinculaciones_almaraz for select using (user_id = auth.uid() or public.es_admin());
drop policy if exists vinc_admin on public.vinculaciones_almaraz;
create policy vinc_admin on public.vinculaciones_almaraz for all using (public.es_admin()) with check (public.es_admin());

drop policy if exists ligas_ver on public.ligas_semanales;
create policy ligas_ver on public.ligas_semanales for select using (auth.uid() is not null);
drop policy if exists ligas_admin on public.ligas_semanales;
create policy ligas_admin on public.ligas_semanales for all using (public.es_admin()) with check (public.es_admin());

drop policy if exists ligas_puntos_ver on public.ligas_puntos;
create policy ligas_puntos_ver on public.ligas_puntos for select using (auth.uid() is not null);
drop policy if exists ligas_puntos_admin on public.ligas_puntos;
create policy ligas_puntos_admin on public.ligas_puntos for all using (public.es_admin()) with check (public.es_admin());

drop policy if exists recompensas_ver on public.recompensas;
create policy recompensas_ver on public.recompensas for select using (user_id = auth.uid() or public.es_admin() or (estado = 'definida' and auth.uid() is not null));
drop policy if exists recompensas_admin on public.recompensas;
create policy recompensas_admin on public.recompensas for all using (public.es_admin()) with check (public.es_admin());

drop policy if exists presencia_ver on public.presencia;
create policy presencia_ver on public.presencia for select using (user_id = auth.uid() or public.es_admin());
drop policy if exists presencia_insertar on public.presencia;
create policy presencia_insertar on public.presencia for insert with check (user_id = auth.uid());
drop policy if exists presencia_editar on public.presencia;
create policy presencia_editar on public.presencia for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists tpartidas_ver on public.turista_partidas;
create policy tpartidas_ver on public.turista_partidas for select using (auth.uid() is not null);
drop policy if exists tpartidas_admin on public.turista_partidas;
create policy tpartidas_admin on public.turista_partidas for all using (public.es_admin()) with check (public.es_admin());

drop policy if exists tempresas_ver on public.turista_empresas;
create policy tempresas_ver on public.turista_empresas for select using (auth.uid() is not null);
drop policy if exists tempresas_admin on public.turista_empresas;
create policy tempresas_admin on public.turista_empresas for all using (public.es_admin()) with check (public.es_admin());

drop policy if exists tpaises_ver on public.turista_paises;
create policy tpaises_ver on public.turista_paises for select using (auth.uid() is not null);
drop policy if exists tpaises_admin on public.turista_paises;
create policy tpaises_admin on public.turista_paises for all using (public.es_admin()) with check (public.es_admin());

drop policy if exists tcartas_ver on public.turista_cartas;
create policy tcartas_ver on public.turista_cartas for select using (auth.uid() is not null and (activa or public.es_admin()));
drop policy if exists tcartas_admin on public.turista_cartas;
create policy tcartas_admin on public.turista_cartas for all using (public.es_admin()) with check (public.es_admin());

drop policy if exists talianzas_ver on public.turista_alianzas;
create policy talianzas_ver on public.turista_alianzas for select using (auth.uid() is not null);
drop policy if exists talianzas_admin on public.turista_alianzas;
create policy talianzas_admin on public.turista_alianzas for all using (public.es_admin()) with check (public.es_admin());

drop policy if exists tprestamos_ver on public.turista_prestamos;
create policy tprestamos_ver on public.turista_prestamos for select using (auth.uid() is not null);
drop policy if exists tprestamos_admin on public.turista_prestamos;
create policy tprestamos_admin on public.turista_prestamos for all using (public.es_admin()) with check (public.es_admin());

drop policy if exists tracha_ver on public.turista_racha_diaria;
create policy tracha_ver on public.turista_racha_diaria for select using (user_id = auth.uid() or public.es_admin());
drop policy if exists tracha_admin on public.turista_racha_diaria;
create policy tracha_admin on public.turista_racha_diaria for all using (public.es_admin()) with check (public.es_admin());

insert into public.turista_cartas (tipo, categoria, titulo, texto, efecto)
select * from (values
  ('mensaje','recompensa','Bono de inversionista','Un inversionista aplaude tu estrategia. ¡Recibes un bono!','{"tipo":"ancoins","valor":100}'::jsonb),
  ('mensaje','castigo','Gasto imprevisto','Tu servidor falló y toca pagar reparaciones.','{"tipo":"ancoins","valor":-50}'::jsonb),
  ('mensaje','tip','Consejo de mercado','Diversifica: tener países en varias zonas reduce el riesgo.','{"tipo":"consejo"}'::jsonb),
  ('correo','recompensa','Premio a la innovación','Tu equipo ganó un premio regional. +80 XP.','{"tipo":"xp","valor":80}'::jsonb),
  ('correo','castigo','Notificación del SAT','Se detectó una inconsistencia en tu declaración.','{"tipo":"ir_sat"}'::jsonb),
  ('correo','pregunta','Pregunta sorpresa','Responde bien y recibe un bono de mercado.','{"tipo":"pregunta","valor":60}'::jsonb)
) as v(tipo, categoria, titulo, texto, efecto)
where not exists (select 1 from public.turista_cartas);


update public.perfiles set rol = 'admin' where lower(email) = 'anahi2820ann@gmail.com';
