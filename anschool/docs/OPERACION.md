# Operación

## Seguridad
- Cambia de inmediato la contraseña de administrador que se compartió en un chat; usa una nueva y única.
- El admin es el perfil con rol admin (supabase/hacer_admin.sql). Nunca pongas credenciales en el código.
- La service-role key solo va en variables de entorno del servidor.
- Las claves BYOK se quedan en el navegador de cada usuario.

## Eventos semanales (Global Tech Tour)
- Admin > Global Tech Tour > partida > "Eventos semanales y premios".
- Cada evento: fechas, tipo (renta o bono), lado del tablero, multiplicador 1.1 a 3, título y premio (texto, XP, AnCoins).
- Al terminar, gana quien más aumentó su valor neto; el premio se entrega solo.
- Sin evento programado, rota uno automático sin premio (se puede apagar).

## Pendiente de revisión
- Términos y privacidad son plantillas: requieren revisión legal.
- Respaldos: exporta las tablas de Supabase periódicamente.
- Costos de IA y límites del plan gratuito de Supabase: revísalos antes de un uso masivo.
- Las partidas antiguas de 32 casillas no son compatibles con el tablero de 44.
