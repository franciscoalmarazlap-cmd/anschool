# Anschool · by A.N.A.H.I.
IA que enseña a pensar. PWA de matemáticas (Next.js 14 + React 18 + TypeScript + Tailwind + Three.js + KaTeX). Rosa y negro.

## Correr
```bash
npm install
cp .env.example .env.local      # opcional: pega tus llaves gratis
npm run dev                      # http://localhost:3000
```
Sin llaves funciona en modo offline-fallback. Para subir a GitHub: `git init && git add . && git commit -m "Anschool MVP"` (`.env.local` no se sube).
Para Vercel agrega las 4 variables de `.env.example` en Settings → Environment Variables.

## Qué incluye
- **Intro animada** "Anschool" letra por letra + "by A.N.A.H.I." (una vez por sesión, con botón Saltar).
- **Tutor socrático** (foto/texto, pistas 1-3, nunca da la respuesta), 3D, voz, Modo Demo.
- **Cuadernos por tema** (`/cuaderno`): apuntes con LaTeX, fotos, ejercicios parecidos generados por IA (solo enunciado + pista), retomar ejercicios.
- **Memoria "Anschool recuerda"**: temas estudiados, ejercicios resueltos, operaciones donde te equivocaste, procedimientos dominados y temas por reforzar. Se inyecta al tutor y al saludo de la llamada.
- **Pizarra** (`/pizarra`): escritura a mano, la IA lee tu letra (te muestra lo que leyó), corrige y guía; "Guía en vivo" al pausar 6 s; guarda en cuaderno.
- **Videollamada** (`/llamada`): avatar animado, se presenta, micrófono on/off, cámara, voz de mujer/hombre, interrupción (hablas y se calla), teclado, "Mostrar mi cuaderno" a la cámara, voz HD Gemini opcional.
- **Router de IA**: Gemini (modelos gratis en cascada) → Groq → NVIDIA NIM → OpenRouter → offline.
- **Perfil de estudiante** (`/perfil`): nombre, avatar, nivel educativo y grado. El nivel se registra una vez (ya no hay interruptor suelto) y todo se adapta: tutor, ejercicios, cuadernos, pizarra, llamada y desafíos. En el primer uso aparece una bienvenida para crearlo (se puede omitir).
- **Zona de Desafíos** (`/desafios`): módulo aislado en `src/modules/challenge-zone/` con 5 minijuegos que se adaptan al nivel (en universidad: matrices, determinantes, valores propios, Gauss-Jordan), **Modo Carreras** (3 zonas matemáticas, nitro limitado, 3 rivales CPU, salas por código), **Garaje/Tienda** (autos, estelas, avatares con EduPuntos), misiones diarias y logros. Cada juego trae "Cómo jugar" animado y pistas (locales o con IA) que nunca dan la respuesta.

## Zona de Desafíos: cómo está integrada (cero regresiones)
- Código nuevo solo en `src/modules/challenge-zone/**` y `src/app/desafios/**`; CSS Modules con raíz `.anschool-challenge-root` (no toca `globals.css`).
- Carga diferida (`next/dynamic`): no pesa en las demás páginas. Todo `requestAnimationFrame`, temporizador, audio y listener se limpia al salir.
- Puente `anschoolBridge.ts` (único archivo que conoce a Anschool): `getCurrentStudentContext()`, `onLessonCompletedAwardPoints()` (no bloqueante, con try/catch) y pistas IA.
- Base de datos aditiva propia (IndexedDB `anschool-games`): `anschool_game_profiles`, `anschool_game_inventory`, `anschool_race_rooms`. No se toca ninguna tabla existente.
- Archivos existentes tocados (mínimos): `AppShell.tsx` (enlaces Desafíos/Perfil y bienvenida), `appContext.tsx` (perfil), `LevelSelector.tsx` (ahora muestra el perfil), `notebooks.ts` (1 llamada no bloqueante que suma EduPuntos), `providerRouter.ts` (modelos), `sw.js` (precache) y `.env.example`.
- Controles: teclado (↑↓←→ / WASD, Espacio salta, Shift nitro, 1-4 para responder), ratón y táctil. Funciona igual en Windows, macOS, Linux, Android e iOS.
- Las salas de carrera son locales (mismo código = misma pista y preguntas); el multijugador en vivo no está incluido.

## Desafíos v3: cualquier tema, personalización y premios

- **Cualquier tema y nivel**: escribe el tema (o elige uno de los 24 reconocidos). Con internet la IA genera las preguntas (marcadas como "IA", no verificadas) y se guardan en caché; sin internet se usan bancos locales por tema, y si el tema no se reconoce se usan retos de tu nivel con aviso.
- **Contra CPU, en línea o sin internet**: la carrera funciona siempre contra bots. Las salas por código son locales (mismo código = misma pista); el multijugador en línea en vivo NO está incluido.
- **Controles**: ↑/W acelera, ↓/S frena y reversa, ←/→ o A/D giran, Espacio salta, Shift/N nitro, 1-4 responden en las puertas. También hay controles táctiles y opción de auto-acelerar.
- **Personalización**: perfil con mujer/hombre/neutro; editor de piloto (peinado, ropa, color, accesorios) y de coche (pintura, calcomanías, alerón, ruedas).
- **Experiencia y premios**: niveles de piloto 1-20 por XP, pista de recompensas por nivel, premios por hitos, mejoras (4 tipos × 5 niveles) y tienda con cosméticos que se desbloquean progresivamente.
- El código se entrega sin comentarios.

## Anschool 2.0 · Fase 1

- Encabezado limpio: un solo botón ⚙️ Configuración (cajón lateral en laptop, hoja inferior en celular) con Modo Demo, Apariencia y tema (oscuro/claro por tema, reducir animaciones, texto grande, alto contraste), Mi proveedor y API de IA, Idioma (ES/EN), Instalar app y acceso al Perfil.
- Idioma ES/EN: la navegación, la configuración, las llaves de API y los títulos de inicio ya cambian; la IA responde en el idioma elegido. El resto de pantallas se traducirá por fases (diccionario en `src/lib/i18n.ts`).
- Multitema: el tutor, el generador de práctica y las preguntas de los juegos ya no se limitan a matemáticas (programación, lógica, ciencias, redacción, IA). Sin internet los bancos locales siguen siendo de matemáticas; otros temas necesitan IA.
- Carrera: líneas de velocidad, farolas, polvo, resplandor y viñeta de nitro; minijuegos con transiciones. Todo respeta "Reducir animaciones" y la preferencia del sistema.

## Anschool 2.0 · puesta en marcha con Supabase

1. Crea un proyecto en supabase.com. En SQL Editor ejecuta `supabase/schema.sql` completo.
2. En Vercel (o `.env.local`) agrega `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` (esta última solo en el servidor, nunca en el repositorio). Las llaves de IA siguen igual.
3. En Supabase, Authentication, URL Configuration: pon tu dirección de Vercel como Site URL y en Redirect URLs agrega `https://TU-DOMINIO/recuperar`.
4. Regístrate en `/registro` con `anahi2820ann@gmail.com` y ejecuta `supabase/hacer_admin.sql` en el SQL Editor para volver admin esa cuenta.
5. Entra a `/admin`: crea prácticas, carga el banco de preguntas por curso, crea salas en `/admin/salas` y cartas en `/admin/turista`.
6. Almaraz Academy: ver `docs/ALMARAZ.md` (firma de enlaces y `/api/sync-almaraz`). Variables: `ALMARAZ_SYNC_SECRET`, `ALMARAZ_SYNC_URL`, `NEXT_PUBLIC_ALMARAZ_ACADEMY_URL`, `NEXT_PUBLIC_ANSCHOOL_URL`.

Sin Supabase configurado Anschool funciona como invitado (todo local). El multijugador usa sondeo cada 2 s, no websockets. Las llaves de IA propias se guardan cifradas en el navegador (ofuscación local, no seguridad fuerte) y nunca en el servidor. Los términos y el aviso de privacidad son plantillas que debe revisar un abogado.

## Modelos gratis (verificados nov 2026)
Cada proveedor se puede sobrescribir con variables (`GROQ_MODELS`, `NVIDIA_NIM_MODELS`, `OPENROUTER_MODELS`, `*_VISION_MODELS`) si alguno se retira, sin tocar código. Si un modelo devuelve error, el router salta al siguiente.

## Gemini (según la página oficial de precios, nov 2026)
`gemini-3.6-flash`, `gemini-3.8-flash`, `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite` (texto/visión) y `gemini-3.8-flash-tts` (voz).
Cada modelo tiene su propia cuota; si uno falla, pasa al siguiente. Cámbialos con `GEMINI_MODELS` en `.env.local`.
El botón de llaves (🔑) prueba tu key y muestra qué modelo respondió.

## Llaves gratis
Google AI Studio https://aistudio.google.com/apikey · Groq https://console.groq.com/keys · NVIDIA https://build.nvidia.com · OpenRouter https://openrouter.ai/settings/keys

## Prueba en 2 minutos
1. Recarga: ve la intro. 2. **Modo Demo** → "Anschool recuerda" se llena con 3 cuadernos.
3. Cuadernos → Fracciones → "Crear ejercicios parecidos" → Practicar.
4. Pizarra: escribe `3x - 5 = 10` con un error → Revisar.
5. Llamada: elige voz, inicia, habla y interrúmpela.

Notas: dictado por voz requiere Chrome/Edge/Safari y HTTPS o localhost; usa audífonos para interrumpir mejor.


## Global Tech Tour · tablero estilo Turista Mundial

El tablero tiene 44 casillas: 32 países repartidos en cuatro lados (África, Asia y Oceanía, Europa, América), grupos de color de 2 a 3 países, casillas de Correo y Mensaje, y cuatro esquinas (Salida, Auditoría SAT, Evento de mercado y Declaración anual). No hay cárcel: el SAT audita al jugador. Completar un grupo de color duplica la renta. Las partidas creadas con el tablero anterior (32 casillas) no son compatibles: crea una partida nueva.

Al tocar cualquier casilla (sea tu turno o no) se abre una ficha con la tarjeta del país y un análisis: a cuántas casillas estás, probabilidad de caer, lo que pagarías o ganarías por renta, el costo de comprar o evolucionar y si completarías un grupo de color. Las empresas se dibujan sobre cada casilla con su nivel y su renta actual, y el tablero anima compras, subidas de nivel, cobros de renta y movimientos de ficha (se desactivan con "Reducir animaciones").

## Cuenta única con Almaraz Academy
El inicio de sesión es correo y contraseña de Supabase. Si Almaraz Academy usa el mismo proyecto de Supabase (mismas llaves en `.env.local`), la misma cuenta entra en ambos sitios. Si Almaraz tiene su propio sistema de cuentas, hace falta un acceso conjunto que requiere conocer ese sistema.
