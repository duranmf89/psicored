# Psicored

Landing para pacientes, formulario y panel interno de Dai. Corre en Cloudflare (Workers + base de datos D1), sin build.

- `public/index.html`: inicio, formulario y carrusel del equipo
- `public/interno/`: panel de Dai (consultas por día, mensajes de WhatsApp, turnos y equipo), con login
- `public/assets/app.js`: textos, precio de la sesión (`PRECIO`, `PRECIO_INT`; la admisión es gratis), WhatsApp (`WA_NUMERO`) y datos de la admisión (`DAI_MIN`, `DAI_LINK`, `DAI_DIR`)
- `src/worker.js`: servidor: guarda el formulario, login, datos del panel, fotos del equipo y links de calendario (`/turno/…`)
- `migrations/`: estructura de la base de datos

Publicado en https://psicored.psicored.workers.dev (panel: `/interno/`).

**Publicación automática:** cada push a `main` en GitHub lo publica Cloudflare (Workers Builds). Los cambios de la base de datos (`migrations/`) se aplican a mano, antes del push.

## Comandos

```sh
npx wrangler dev                                   # probar en local: http://localhost:8787 (usa .dev.vars)
npx wrangler d1 migrations apply psicored --remote # aplicar cambios de la base
npx wrangler deploy                                # publicar a mano (normalmente no hace falta)
npx wrangler secret put ADMIN_PASSWORD             # cambiar la contraseña del panel
```

Para probar en local hace falta un archivo `.dev.vars` (no se sube) con `ADMIN_PASSWORD=…` y `SESSION_SECRET=…`.

## Pendiente

- Dominio propio, mail de aviso a Dai y mail de confirmación al paciente (fase 2)
- Cargar `WA_NUMERO`, datos de pago y datos de la admisión de Dai
- Política de privacidad y términos
- Sacar el aviso de versión de prueba y el `noindex`
