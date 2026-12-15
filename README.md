# Psicored

Sitio estático (HTML, CSS y JS, sin build). **Versión de prueba.**

- `index.html`: landing y formulario para pacientes
- `interno/`: maqueta del panel de consultas, con datos de ejemplo y sin seguridad
- `assets/app.js`: textos, precios (`PRECIO`, `PRECIO_INT`) y número de WhatsApp (`WA_NUMERO`)

Para verlo en local: `python3 -m http.server` y abrir http://localhost:8000

## Antes de lanzar

- Guardar las consultas en una base real y avisar por email (hoy quedan solo en el navegador de quien las carga)
- Ingreso real para el panel
- Cargar `WA_NUMERO`
- Política de privacidad y términos
- Fotos del equipo
- Sacar el aviso de versión de prueba y el `noindex`
