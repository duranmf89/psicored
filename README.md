# Psicored

Landing para pacientes, formulario y panel interno de Dai. Corre en Cloudflare (Workers + base de datos D1), sin build.

- `public/index.html`: inicio, formulario y carrusel del equipo
- `public/interno/`: panel de Dai (consultas por día, mensajes de WhatsApp, turnos y equipo), con login y cambio de contraseña
- `public/privacidad/`: privacidad y términos (borrador: falta revisión legal y completar lo marcado)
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
./scripts/backup.sh                                # bajar una copia de la base a backups/ (no se sube a GitHub)
```

Para probar en local hace falta un archivo `.dev.vars` (no se sube) con `ADMIN_PASSWORD=…`, `SESSION_SECRET=…` y `TURNSTILE_SECRET=1x0000000000000000000000000000000AA` (clave de prueba).

La contraseña del panel la cambia Dai desde el panel. `ADMIN_PASSWORD` es solo la inicial. Si se olvida la suya: `npx wrangler d1 execute psicored --remote --command "DELETE FROM config WHERE k='pass'"` vuelve a la inicial.

Cloudflare guarda 30 días de historial de la base: `npx wrangler d1 time-travel restore psicored --timestamp=…` la vuelve a un momento anterior.

## Al conectar el dominio

1. Cambiar la dirección en `public/index.html` (canonical, og:url, og:image, JSON-LD), `public/robots.txt` y `public/sitemap.xml`.
2. Agregar el dominio al widget de Turnstile "Psicored formulario" (Cloudflare → Turnstile).
3. Mails: dar de alta el dominio en Email Service → Email Sending, agregar a `wrangler.jsonc` `"send_email": [{ "name": "EMAIL" }]` y las variables `MAIL_FROM` (ej. `Psicored <hola@…>`) y `MAIL_DAI` (su Gmail, verificado). La confirmación al paciente (`MAIL_PACIENTES: "1"`) requiere el plan pago de Workers.
4. `ADMIN_USER` en `public/assets/app.js` y la variable `ADMIN_EMAIL` con el usuario hola@.

## Pendiente

- Dominio propio (ver arriba)
- Cargar `WA_NUMERO`, datos de pago y datos de la admisión de Dai
- Revisión legal de privacidad y términos
- Sacar el aviso de versión de prueba y el `noindex`
