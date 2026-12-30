# Vinculación con Almaraz Academy

Ambas plataformas están desacopladas y se comunican por dos canales: enlaces firmados (Almaraz → Anschool) y la ruta `/api/sync-almaraz` (Anschool ↔ Almaraz).

## Variables de entorno

| Variable | Dónde | Uso |
| --- | --- | --- |
| `ALMARAZ_SYNC_SECRET` | servidor | Llave compartida. Firma los enlaces (HMAC-SHA256) y autentica `/api/sync-almaraz` y los envíos hacia Almaraz. |
| `ALMARAZ_SYNC_URL` | servidor | URL de Almaraz que recibe los payloads de estado. Si falta, no se empuja nada (solo se devuelven los payloads). |
| `NEXT_PUBLIC_ANSCHOOL_URL` | cliente | Origen público de Anschool, usado para armar enlaces de vinculación. |
| `NEXT_PUBLIC_ALMARAZ_ACADEMY_URL` | cliente | Origen público de Almaraz Academy. |
| `SUPABASE_SERVICE_ROLE_KEY` | servidor | Necesaria para todas las rutas de servidor. |

## Almaraz → Anschool: enlaces

Parámetros de la URL de entrada (`/?...`):

`curso`, `tema`, `practica` (código, p. ej. `PRAC-001`), `id_alumno` (`An_XXXXX`), `gen` (generación) y `sig`.

Sin `id_alumno` y `sig` el enlace solo abre la práctica (el botón «Copiar enlace de vinculación» del admin genera este tipo). Con ambos, además vincula la cuenta del alumno.

### Firma (`src/lib/almarazSign.ts`)

```
exp = floor(now_ms / 1000) + ttl_segundos          (ttl mínimo 60 s)
mensaje = id_alumno | curso | gen | exp            (separador "|", ningún campo puede contenerlo)
sig = exp + "." + hex( HMAC_SHA256(ALMARAZ_SYNC_SECRET, mensaje) )
```

`gen` vacío se firma como cadena vacía. El enlace vence cuando `exp * 1000 <= ahora`. `curso` y `gen` deben coincidir exactamente con los parámetros de la URL.

Ejemplo en Node:

```js
const { createHmac } = require('node:crypto');
const exp = Math.floor(Date.now() / 1000) + 7 * 86400;
const sig = `${exp}.${createHmac('sha256', SECRET).update(`An_12345|gen01|G1|${exp}`).digest('hex')}`;
const url = `${ANSCHOOL}/?curso=gen01&tema=modulo2&practica=PRAC-001&id_alumno=An_12345&gen=G1&sig=${sig}`;
```

También puede generarse desde `/admin/enlaces`.

## Anschool → Almaraz: `/api/sync-almaraz`

Autenticación: `Authorization: Bearer <ALMARAZ_SYNC_SECRET>` (o sesión de administrador). Límite: 60 solicitudes por minuto por IP.

- `GET /api/sync-almaraz?id_alumno=An_XXXXX` → `{ ok, id_alumno, payloads: [...] }`. Solo lectura.
- `POST /api/sync-almaraz` con `{ "id_alumno": "An_XXXXX" }` → calcula los payloads y, si `ALMARAZ_SYNC_URL` está configurada, los envía uno por uno por `POST` con el mismo `Bearer`. Respuesta: `{ estado: "sincronizado" | "parcial" | "no_configurado", enviados, fallidos }`. Los premios `aprobada` pasan a `sincronizada` solo si no hubo fallos.

Anschool también empuja de forma silenciosa al enviar un proyecto, aprobar una práctica de estudio y aprobar un premio.

### Payload

```json
{
  "id_alumno": "An_12345",
  "practica": "PRAC-001",
  "estado": "completada | en_revision | aprobada",
  "calificacion": 8.5,
  "enlace_proyecto": "https://github.com/...",
  "premios": [{ "codigo": "TOR-AB12-CD34", "tipo": "cupon", "descripcion": "...", "valor": "30%", "puesto": 1 }]
}
```

- `estado`: `aprobada` si la entrega está aprobada (calificación ≥ mínima, 7.5 por defecto); `en_revision` si está enviada; `completada` si fue calificada sin aprobar.
- `calificacion`: 0–10 con dos decimales.
- `enlace_proyecto`: solo prácticas de proyecto con enlace http(s) válido.
- `premios`: solo premios aprobados o ya sincronizados del alumno.
- Si el alumno solo tiene premios y ninguna entrega, se envía un payload con `practica: ""`.

## Recompensas

1. En `/admin/torneo` se definen premios (1.º, 2.º, 3.º o puntaje mínimo).
2. Al cerrar la semana se generan premios `pendiente` con código único `TOR-XXXX-XXXX`, ligados al `user_id` y a su `id_alumno`.
3. El admin los aprueba (`aprobada`) y se sincronizan a Almaraz (`sincronizada`).
4. El alumno ve el código solo cuando el premio está aprobado.
