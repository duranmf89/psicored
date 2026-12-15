/* =========================================================
   Psicored · servidor (Cloudflare Worker)
   - POST /api/consultas          formulario público de la web
   - POST /api/login | /api/logout ingreso de Dai
   - /api/admin/*                  datos del panel (requiere sesión)
   - GET /api/equipo               equipo público para el carrusel del inicio
   - GET /api/foto/<id>            foto de una psicóloga
   - GET /turno/<token>            página "Agregar a mi calendario"
   - GET /turno/<token>.ics        archivo de calendario
   Todo lo demás lo sirve Cloudflare directo desde /public.
   Secretos (npx wrangler secret put …): ADMIN_PASSWORD (contraseña inicial, hasta que Dai
   ponga la suya desde el panel), SESSION_SECRET, TURNSTILE_SECRET
   Mails (apagados hasta tener dominio): binding EMAIL + vars MAIL_FROM, MAIL_DAI, MAIL_PACIENTES
   ========================================================= */

const TZ = 'America/Argentina/Cordoba';   // Argentina: UTC-3 todo el año
const AR_OFFSET_H = 3;
const ESTADOS = ['nueva', 'contactada', 'entrevista', 'derivada', 'nosiguio'];
const ORIGENES = ['ig', 'ads', 'google', 'wa'];
const SESION_DIAS = 30;

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const p = url.pathname;
    try {
      if (p === '/api/consultas' && req.method === 'POST') return await crearConsulta(req, env, ctx);
      if (p === '/api/equipo' && req.method === 'GET') return await equipoPublico(env);
      if (p.startsWith('/api/foto/') && req.method === 'GET') return await foto(env, p.slice('/api/foto/'.length));
      if (p === '/api/login' && req.method === 'POST') return await login(req, env);
      if (p === '/api/logout' && req.method === 'POST') return json({ ok: true }, 200, { 'set-cookie': cookie('', 0) });
      if (p.startsWith('/api/admin/')) {
        if (!(await sesionValida(req, env))) return json({ error: 'auth' }, 401);
        if (req.method !== 'GET' && !mismoOrigen(req)) return json({ error: 'origen' }, 403);
        return await admin(req, env, p.slice('/api/admin/'.length));
      }
      if (p.startsWith('/turno/')) return await turno(env, url, p.slice('/turno/'.length));
      if (p.startsWith('/api/')) return json({ error: 'no existe' }, 404);
      return env.ASSETS.fetch(req);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: 'server' }, 500);
    }
  },
};

/* ---------- utilidades ---------- */
class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const json = (d, status = 200, h = {}) => new Response(JSON.stringify(d), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...h },
});
const txt = (v, n) => String(v ?? '').trim().slice(0, n);
const lista = (v) => (Array.isArray(v) ? v.slice(0, 12).map((x) => txt(x, 80)).filter(Boolean) : []);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const token = (n = 18) => b64url(crypto.getRandomValues(new Uint8Array(n)));
const enc = new TextEncoder();

async function leerJson(req, max = 20000) {
  if (!(req.headers.get('content-type') || '').includes('application/json')) throw new HttpError(415, 'formato');
  const t = await req.text();
  if (t.length > max) throw new HttpError(413, 'muy grande');
  try { return JSON.parse(t) || {}; } catch { throw new HttpError(400, 'json'); }
}
function mismoOrigen(req) {
  const o = req.headers.get('origin');
  return !o || o === new URL(req.url).origin;
}
async function sha256(s) { return b64url(await crypto.subtle.digest('SHA-256', enc.encode(s))); }
async function claveIp(req, env, tipo) {
  const ip = req.headers.get('cf-connecting-ip') || 'local';
  return tipo + ':' + (await sha256(ip + (env.SESSION_SECRET || ''))).slice(0, 22);
}
/* true si esa clave ya hizo `max` intentos en la ventana; si no, registra uno más */
async function limitado(env, k, max, ventanaSeg) {
  const ahora = Date.now();
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM hits WHERE k = ? AND t > ?').bind(k, ahora - ventanaSeg * 1000).first();
  if (r.n >= max) return true;
  await env.DB.batch([
    env.DB.prepare('INSERT INTO hits (k, t) VALUES (?, ?)').bind(k, ahora),
    env.DB.prepare('DELETE FROM hits WHERE t < ?').bind(ahora - 86400000),
  ]);
  return false;
}

/* ---------- formulario público ---------- */
/* Cloudflare Turnstile: verificación invisible. Sin TURNSTILE_SECRET no se exige. */
async function esHumano(req, env, tok) {
  if (!env.TURNSTILE_SECRET) return true;
  if (!tok) return false;
  const f = new FormData();
  f.append('secret', env.TURNSTILE_SECRET); f.append('response', tok);
  const ip = req.headers.get('cf-connecting-ip'); if (ip) f.append('remoteip', ip);
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: f });
    return !!(await r.json()).success;
  } catch (e) { console.error('turnstile', e); return false; }
}
async function crearConsulta(req, env, ctx) {
  const b = await leerJson(req);
  if (b.web) return json({ ok: true });   // campo trampa: lo completan solo los robots
  if (!(await esHumano(req, env, txt(b.ts, 4000)))) throw new HttpError(400, 'robot');
  const c = {
    name: txt(b.name, 80), wa: txt(b.wa, 30), email: txt(b.email, 120).toLowerCase(),
    pais: txt(b.pais, 60) || 'Argentina', os: txt(b.os, 80), src: txt(b.src, 10),
    para: txt(b.para, 80), temas: lista(b.temas), antes: txt(b.antes, 80), modalidad: txt(b.mod, 80), horas: lista(b.horas),
  };
  if (c.name.length < 2 || c.wa.replace(/\D/g, '').length < 8) throw new HttpError(400, 'datos');
  if (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) c.email = '';
  if (!ORIGENES.includes(c.src)) c.src = '';
  if (await limitado(env, await claveIp(req, env, 'form'), 5, 3600)) throw new HttpError(429, 'muchas');
  await env.DB.prepare(`INSERT INTO consultas (id, created_at, name, wa, email, pais, os, src, para, temas, antes, modalidad, horas)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(crypto.randomUUID(), Date.now(), c.name, c.wa, c.email, c.pais, c.os, c.src, c.para,
      JSON.stringify(c.temas), c.antes, c.modalidad, JSON.stringify(c.horas)).run();
  ctx.waitUntil(avisos(env, new URL(req.url).origin, c));
  return json({ ok: true });
}

/* ---------- mails ----------
   Cloudflare Email Service (env.EMAIL.send). Se activan cuando el dominio esté en Cloudflare:
   - MAIL_FROM: remitente, ej. "Psicored <hola@psicored.com.ar>"
   - MAIL_DAI: Gmail de Dai (con el plan gratis tiene que ser una dirección verificada)
   - MAIL_PACIENTES = "1": confirmación al paciente (requiere el plan pago de Workers)
   Sin configurar, no se manda nada. Un mail que falla no frena el formulario. */
const RESPUESTA = '24 horas hábiles';
const ORIGEN_TXT = { ig: 'Instagram', ads: 'un anuncio', google: 'Google', wa: 'WhatsApp' };
function mailHtml(titulo, parrafos, boton) {
  return `<!DOCTYPE html><html lang="es"><body style="margin:0;background:#F6F4F0;font-family:Helvetica,Arial,sans-serif;color:#1E2B36">
<div style="max-width:520px;margin:0 auto;padding:28px 20px">
<p style="font-size:22px;font-weight:800;margin:0 0 18px;color:#2F4A62">psico<span style="color:#A9C6DE">|</span><span style="color:#D9542F">red</span></p>
<div style="background:#fff;border-radius:20px;padding:24px;border:1px solid #E2E0DA">
<h1 style="font-size:22px;line-height:1.2;margin:0 0 14px;color:#2F4A62">${esc(titulo)}</h1>
${parrafos.map((x) => `<p style="font-size:16px;line-height:1.5;margin:0 0 12px">${esc(x)}</p>`).join('')}
${boton ? `<p style="margin:20px 0 0"><a href="${esc(boton.url)}" style="display:inline-block;background:#D9542F;color:#fff;text-decoration:none;font-weight:700;padding:13px 22px;border-radius:99px">${esc(boton.txt)}</a></p>` : ''}
</div></div></body></html>`;
}
async function mandar(env, m) {
  try { await env.EMAIL.send({ from: env.MAIL_FROM, ...m }); }
  catch (e) { console.error('mail', e.code || '', e.message); }
}
async function avisos(env, sitio, c) {
  if (!env.EMAIL || !env.MAIL_FROM) return;
  const nombre = c.name.split(/\s+/), corto = nombre[0] + (nombre[1] ? ' ' + nombre[1][0] + '.' : '');
  const hora = new Intl.DateTimeFormat('es-AR', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(Date.now());
  const envios = [];
  if (env.MAIL_DAI) {   // sin temas ni datos de salud: el detalle se ve en el panel
    const p = [`Llegó una consulta nueva desde la web a las ${hora} h: ${corto}${c.src ? ', que llegó por ' + ORIGEN_TXT[c.src] : ''}.`, 'Entrá al panel para ver las respuestas y escribirle.'];
    envios.push(mandar(env, { to: env.MAIL_DAI, subject: `Nueva consulta: ${corto}`, text: p.join('\n\n') + `\n\n${sitio}/interno/`,
      html: mailHtml('Tenés una consulta nueva', p, { url: sitio + '/interno/', txt: 'Abrir el panel' }) }));
  }
  if (env.MAIL_PACIENTES === '1' && c.email) {
    const p = [`Hola ${nombre[0]}, gracias por escribirnos. Recibimos tu consulta.`,
      `Dai te va a escribir por WhatsApp dentro de las próximas ${RESPUESTA} para coordinar tu admisión, que es gratis.`,
      'Si estás atravesando una urgencia, llamá al 107 o acercate a la guardia más cercana.',
      'Tus datos se tratan de forma confidencial. Si tenés alguna duda, respondé este mail.'];
    envios.push(mandar(env, { to: c.email, replyTo: env.MAIL_FROM, subject: 'Recibimos tu consulta · Psicored', text: p.join('\n\n') + '\n\nDai · Psicored',
      html: mailHtml('Recibimos tu consulta', [...p, 'Dai · Psicored'], { url: sitio + '/privacidad/', txt: 'Cómo cuidamos tus datos' }) }));
  }
  await Promise.all(envios);
}

/* ---------- ingreso de Dai ---------- */
async function firmar(env, datos) {
  if (!env.SESSION_SECRET) throw new Error('Falta el secreto SESSION_SECRET');
  const k = await crypto.subtle.importKey('raw', enc.encode(env.SESSION_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', k, enc.encode(datos)));
}
function cookie(valor, maxAge) {
  return `ps_s=${valor}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}
async function iguales(a, b) {
  const [x, y] = await Promise.all([sha256(a), sha256(b)]);
  let d = 0; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
}
const cfg = async (env, k) => (await env.DB.prepare('SELECT v FROM config WHERE k = ?').bind(k).first())?.v;
const setCfg = (env, k, v) => env.DB.prepare('INSERT INTO config (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v').bind(k, v);

/* contraseña guardada con PBKDF2 (sal al azar, 100.000 vueltas): "pbkdf2$vueltas$sal$hash" */
const PBKDF2_VUELTAS = 100000;
async function hashPass(pass, sal = crypto.getRandomValues(new Uint8Array(16)), vueltas = PBKDF2_VUELTAS) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: vueltas }, k, 256);
  return `pbkdf2$${vueltas}$${b64url(sal)}$${b64url(bits)}`;
}
const desdeB64url = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function passCorrecta(env, pass) {
  const guardada = await cfg(env, 'pass');
  if (guardada) {
    const [, vueltas, sal] = guardada.split('$');
    return iguales(await hashPass(pass, desdeB64url(sal), Number(vueltas)), guardada);
  }
  if (!env.ADMIN_PASSWORD) throw new HttpError(503, 'sin configurar');
  return iguales(pass, env.ADMIN_PASSWORD);
}
/* la sesión lleva la "versión": al cambiar la contraseña sube y se cierran las demás sesiones */
async function cookieSesion(env) {
  const datos = `${Date.now() + SESION_DIAS * 86400000}-${(await cfg(env, 'sv')) || '0'}`;
  return cookie(datos + '.' + (await firmar(env, datos)), SESION_DIAS * 86400);
}
async function login(req, env) {
  if (!mismoOrigen(req)) throw new HttpError(403, 'origen');
  const b = await leerJson(req);
  if (await limitado(env, await claveIp(req, env, 'login'), 6, 900)) throw new HttpError(429, 'muchas');
  const okMail = !env.ADMIN_EMAIL || txt(b.email, 120).toLowerCase() === env.ADMIN_EMAIL.toLowerCase();
  const okPass = await passCorrecta(env, txt(b.password, 200));
  if (!okMail || !okPass) throw new HttpError(401, 'datos');
  return json({ ok: true }, 200, { 'set-cookie': await cookieSesion(env) });
}
async function cambiarPass(req, env) {
  const b = await leerJson(req);
  if (await limitado(env, await claveIp(req, env, 'login'), 6, 900)) throw new HttpError(429, 'muchas');
  if (!(await passCorrecta(env, txt(b.actual, 200)))) throw new HttpError(401, 'actual');
  const nueva = String(b.nueva || '');
  if (nueva.length < 10 || nueva.length > 200) throw new HttpError(400, 'corta');
  const sv = String(Number((await cfg(env, 'sv')) || '0') + 1);
  await env.DB.batch([setCfg(env, 'pass', await hashPass(nueva)), setCfg(env, 'sv', sv)]);
  return json({ ok: true }, 200, { 'set-cookie': await cookieSesion(env) });
}
async function sesionValida(req, env) {
  const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)ps_s=([^;]+)/);
  if (!m) return false;
  const [datos, firma] = m[1].split('.');
  if (!datos || !firma) return false;
  const [vence, sv] = datos.split('-');
  if (!(Number(vence) > Date.now()) || !(await iguales(firma, await firmar(env, datos)))) return false;
  return sv === ((await cfg(env, 'sv')) || '0');
}

/* ---------- panel ---------- */
const filaConsulta = (r) => ({ ...r, temas: JSON.parse(r.temas || '[]'), horas: JSON.parse(r.horas || '[]') });

async function admin(req, env, ruta) {
  const m = req.method;
  const [recurso, id] = ruta.split('/');

  if (recurso === 'password' && m === 'POST') return cambiarPass(req, env);

  if (recurso === 'datos' && m === 'GET') {
    const [c, p, t] = await env.DB.batch([
      env.DB.prepare('SELECT * FROM consultas ORDER BY created_at DESC LIMIT 1000'),
      env.DB.prepare('SELECT * FROM psicologas WHERE activa = 1 ORDER BY orden, name'),
      env.DB.prepare('SELECT * FROM turnos ORDER BY start'),
    ]);
    return json({ consultas: c.results.map(filaConsulta), psicologas: p.results, turnos: t.results });
  }

  if (recurso === 'consultas' && id && m === 'PATCH') {
    const b = await leerJson(req);
    if (b.st !== undefined) {
      if (!ESTADOS.includes(b.st)) throw new HttpError(400, 'estado');
      await env.DB.prepare('UPDATE consultas SET st = ? WHERE id = ?').bind(b.st, id).run();
    }
    if (b.note !== undefined) await env.DB.prepare('UPDATE consultas SET note = ? WHERE id = ?').bind(txt(b.note, 4000), id).run();
    return json({ ok: true });
  }
  if (recurso === 'consultas' && id && m === 'DELETE') {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM turnos WHERE consulta_id = ?').bind(id),
      env.DB.prepare('DELETE FROM consultas WHERE id = ?').bind(id),
    ]);
    return json({ ok: true });
  }

  if (recurso === 'psicologas' && (m === 'POST' || (m === 'PATCH' && id))) {
    const b = await leerJson(req);
    const p = {
      name: txt(b.name, 80), wa: txt(b.wa, 30), email: txt(b.email, 120), direccion: txt(b.direccion, 200),
      link: txt(b.link, 300), dur: Math.min(240, Math.max(10, parseInt(b.dur, 10) || 50)),
      bio: txt(b.bio, 600), esp: txt(b.esp, 120), publica: b.publica === false ? 0 : 1,
    };
    if (p.name.length < 2) throw new HttpError(400, 'nombre');
    if (m === 'POST') {
      const nuevo = crypto.randomUUID();
      await env.DB.prepare(`INSERT INTO psicologas (id, name, wa, email, direccion, link, dur, bio, esp, publica, orden, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, (SELECT COALESCE(MAX(orden), 0) + 1 FROM psicologas), ?)`)
        .bind(nuevo, p.name, p.wa, p.email, p.direccion, p.link, p.dur, p.bio, p.esp, p.publica, Date.now()).run();
      return json({ ok: true, id: nuevo });
    }
    await env.DB.prepare('UPDATE psicologas SET name = ?, wa = ?, email = ?, direccion = ?, link = ?, dur = ?, bio = ?, esp = ?, publica = ? WHERE id = ?')
      .bind(p.name, p.wa, p.email, p.direccion, p.link, p.dur, p.bio, p.esp, p.publica, id).run();
    return json({ ok: true });
  }
  if (recurso === 'psicologas' && id && ruta.endsWith('/foto') && m === 'PUT') {
    const b = await leerJson(req, 700000);
    const mt = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(b.data || '');
    if (!mt) throw new HttpError(400, 'foto');
    const bytes = Uint8Array.from(atob(mt[1]), (c) => c.charCodeAt(0));
    if (bytes.length > 500000 || bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new HttpError(400, 'foto');
    const v = Date.now();
    await env.DB.batch([
      env.DB.prepare('INSERT INTO fotos (id, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at').bind(id, bytes, v),
      env.DB.prepare('UPDATE psicologas SET foto_v = ? WHERE id = ?').bind(v, id),
    ]);
    return json({ ok: true, foto_v: v });
  }
  if (recurso === 'psicologas' && id && ruta.endsWith('/foto') && m === 'DELETE') {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM fotos WHERE id = ?').bind(id),
      env.DB.prepare('UPDATE psicologas SET foto_v = 0 WHERE id = ?').bind(id),
    ]);
    return json({ ok: true });
  }
  if (recurso === 'orden' && m === 'PUT') {   // b.ids: ids de psicólogas en el orden nuevo
    const b = await leerJson(req);
    const ids = Array.isArray(b.ids) ? b.ids.slice(0, 200).map((x) => txt(x, 60)) : [];
    if (ids.length) await env.DB.batch(ids.map((x, i) => env.DB.prepare('UPDATE psicologas SET orden = ? WHERE id = ?').bind(i + 1, x)));
    return json({ ok: true });
  }
  if (recurso === 'psicologas' && id && !ruta.endsWith('/foto') && m === 'DELETE') {
    await env.DB.prepare('UPDATE psicologas SET activa = 0 WHERE id = ?').bind(id).run();   // se oculta, sus turnos siguen andando
    return json({ ok: true });
  }

  if (recurso === 'turnos' && m === 'POST') {
    const b = await leerJson(req);
    const tipo = b.tipo === 'sesion' ? 'sesion' : 'admision';
    const consulta = await env.DB.prepare('SELECT id FROM consultas WHERE id = ?').bind(txt(b.consulta_id, 60)).first();
    if (!consulta) throw new HttpError(400, 'consulta');
    let psi = null;
    if (tipo === 'sesion') {
      psi = await env.DB.prepare('SELECT id FROM psicologas WHERE id = ?').bind(txt(b.psicologa_id, 60)).first();
      if (!psi) throw new HttpError(400, 'psicologa');
    }
    const f = /^(\d{4})-(\d{2})-(\d{2})$/.exec(b.fecha || ''), h = /^(\d{2}):(\d{2})$/.exec(b.hora || '');
    if (!f || !h) throw new HttpError(400, 'fecha');
    const start = Date.UTC(+f[1], +f[2] - 1, +f[3], +h[1] + AR_OFFSET_H, +h[2]);
    const t = {
      id: crypto.randomUUID(), tipo, start, dur: Math.min(240, Math.max(5, parseInt(b.dur, 10) || (tipo === 'sesion' ? 50 : 15))),
      modalidad: b.modalidad === 'presencial' ? 'presencial' : 'online', lugar: txt(b.lugar, 300),
      tok_pac: token(), tok_psi: tipo === 'sesion' ? token() : null,
    };
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO turnos (id, consulta_id, tipo, psicologa_id, start, dur, modalidad, lugar, tok_pac, tok_psi, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(t.id, consulta.id, tipo, psi ? psi.id : null, start, t.dur, t.modalidad, t.lugar, t.tok_pac, t.tok_psi, Date.now()),
      env.DB.prepare('UPDATE consultas SET st = ? WHERE id = ?').bind(tipo === 'sesion' ? 'derivada' : 'entrevista', consulta.id),
    ]);
    return json({ ok: true, turno: { ...t, consulta_id: consulta.id, psicologa_id: psi ? psi.id : null } });
  }
  if (recurso === 'turnos' && id && m === 'DELETE') {
    await env.DB.prepare('DELETE FROM turnos WHERE id = ?').bind(id).run();
    return json({ ok: true });
  }

  throw new HttpError(404, 'no existe');
}

/* ---------- equipo público ---------- */
async function equipoPublico(env) {
  const r = await env.DB.prepare('SELECT id, name, bio, esp, foto_v FROM psicologas WHERE activa = 1 AND publica = 1 ORDER BY orden, name').all();
  return json({ equipo: r.results.map((p) => ({
    id: p.id, name: p.name, bio: p.bio, esp: p.esp, foto: p.foto_v ? `/api/foto/${p.id}?v=${p.foto_v}` : '',
  })) }, 200, { 'cache-control': 'public, max-age=60' });
}
async function foto(env, id) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response('', { status: 404 });
  const r = await env.DB.prepare('SELECT data FROM fotos WHERE id = ?').bind(id).first();
  if (!r) return new Response('', { status: 404 });
  return new Response(new Uint8Array(r.data), { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable' } });
}

/* ---------- link de calendario ---------- */
async function turno(env, url, resto) {
  const esIcs = resto.endsWith('.ics');
  const tok = esIcs ? resto.slice(0, -4) : resto;
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(tok)) return pagina404();
  const t = await env.DB.prepare(`SELECT t.*, c.name AS pac_name, c.wa AS pac_wa, p.name AS psi_name
    FROM turnos t JOIN consultas c ON c.id = t.consulta_id LEFT JOIN psicologas p ON p.id = t.psicologa_id
    WHERE t.tok_pac = ? OR t.tok_psi = ?`).bind(tok, tok).first();
  if (!t) return pagina404();

  const paraPsi = tok === t.tok_psi;
  const pac = t.pac_name.split(/\s+/);
  const pacCorto = pac[0] + (pac[1] ? ' ' + pac[1][0] + '.' : '');
  const titulo = t.tipo === 'admision' ? 'Admisión con Dai · Psicored'
    : paraPsi ? `Sesión con ${pacCorto} · Psicored` : `Sesión con ${t.psi_name || 'tu psicóloga'} · Psicored`;
  const online = t.modalidad === 'online';
  const lugar = t.lugar || (online ? 'Online' : '');
  const detalle = [
    online ? (t.lugar ? 'Videollamada: ' + t.lugar : 'Por videollamada. El link te llega por WhatsApp.') : 'Presencial' + (t.lugar ? ': ' + t.lugar : ''),
    paraPsi ? `Paciente: ${t.pac_name} · WhatsApp ${t.pac_wa}` : 'Si no podés asistir, avisá por WhatsApp con anticipación.',
  ].join('\n');
  const ev = { uid: tok + '@psicored', titulo, detalle, lugar, start: t.start, end: t.start + t.dur * 60000, url: url.origin + '/turno/' + tok };

  if (esIcs) {
    return new Response(ics(ev), { headers: {
      'content-type': 'text/calendar; charset=utf-8', 'content-disposition': 'inline; filename="turno-psicored.ics"', 'cache-control': 'no-store',
    } });
  }
  return new Response(paginaTurno(ev, t, online), { headers: {
    'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer',
  } });
}

const fechaIcs = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const escIcs = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function plegar(linea) {   // las líneas de un .ics no deben pasar de 75 bytes (los acentos ocupan 2)
  const out = []; let l = '', n = 0;
  for (const ch of linea) {
    const b = enc.encode(ch).length;
    if (n + b > 74) { out.push(l); l = ' '; n = 1; }
    l += ch; n += b;
  }
  out.push(l); return out.join('\r\n');
}
function ics(ev) {
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Psicored//Turnos//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', 'UID:' + ev.uid, 'DTSTAMP:' + fechaIcs(Date.now()), 'DTSTART:' + fechaIcs(ev.start), 'DTEND:' + fechaIcs(ev.end),
    'SUMMARY:' + escIcs(ev.titulo), 'DESCRIPTION:' + escIcs(ev.detalle), 'LOCATION:' + escIcs(ev.lugar), 'URL:' + ev.url,
    'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:' + escIcs(ev.titulo), 'END:VALARM',
    'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', 'DESCRIPTION:' + escIcs(ev.titulo), 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].map(plegar).join('\r\n');
}

function paginaTurno(ev, t, online) {
  const q = (o) => new URLSearchParams(o).toString();
  const google = 'https://calendar.google.com/calendar/render?' + q({
    action: 'TEMPLATE', text: ev.titulo, dates: fechaIcs(ev.start) + '/' + fechaIcs(ev.end), details: ev.detalle + '\n\n' + ev.url, location: ev.lugar,
  });
  const iso = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const outlook = 'https://outlook.live.com/calendar/0/deeplink/compose?' + q({
    path: '/calendar/action/compose', rru: 'addevent', subject: ev.titulo, startdt: iso(ev.start), enddt: iso(ev.end), body: ev.detalle, location: ev.lugar,
  });
  const fAr = new Intl.DateTimeFormat('es-AR', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' }).format(ev.start);
  const hAr = new Intl.DateTimeFormat('es-AR', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(ev.start);
  const pasado = ev.end < Date.now();
  const icono = (d) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const cal = icono('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>');
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>${esc(ev.titulo)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Figtree:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/styles.css">
<style>
.tw{max-width:480px;margin:0 auto;padding:28px 20px 60px}.tc{background:#fff;border:1.5px solid var(--line);border-radius:var(--r-xl);padding:24px;margin-top:20px}
.tc h1{font-family:'Bricolage Grotesque',sans-serif;font-size:28px;line-height:1.1}.tdate{font-size:20px;font-weight:700;margin-top:14px;text-transform:capitalize}
.tbtns{display:flex;flex-direction:column;gap:10px;margin-top:22px}.tbtns .btn{justify-content:flex-start}.tbtns .btn.ghost{background:#fff}
.tbtns .rec{order:-1}.tbtns .rec::after{content:'Recomendado para tu teléfono';margin-left:auto;font-size:12px;font-weight:600;opacity:.8}
</style></head><body>
<main class="tw">
  <span class="wordmark" style="font-size:26px">psico<span class="bar">|</span><span class="red">red</span></span>
  <div class="tc">
    <span class="chip ${pasado ? 'mute' : 'info'}">${pasado ? 'Este turno ya pasó' : t.tipo === 'admision' ? 'Admisión' : 'Primera sesión'}</span>
    <h1 class="mt14">${esc(ev.titulo.replace(' · Psicored', ''))}</h1>
    <p class="tdate">${esc(fAr)}, ${esc(hAr)} h</p>
    <p class="small muted">Hora de Argentina · ${t.dur} minutos</p>
    <p class="small mt6" id="local" hidden></p>
    <p class="mt14">${online ? (t.lugar ? `Online · <a href="${esc(t.lugar)}" rel="noopener" style="color:var(--pizarra);font-weight:600;word-break:break-all">${esc(t.lugar)}</a>` : 'Online, por videollamada') : 'Presencial' + (t.lugar ? ' · ' + esc(t.lugar) : '')}</p>
    ${pasado ? '' : `<p class="mt18" style="font-weight:700">Agregalo a tu calendario</p>
    <div class="tbtns">
      <a class="btn ghost" id="b-apple" href="${esc(ev.url)}.ics">${cal} Apple (iPhone, iPad, Mac)</a>
      <a class="btn ghost" id="b-google" href="${esc(google)}" target="_blank" rel="noopener">${cal} Google Calendar</a>
      <a class="btn ghost" id="b-outlook" href="${esc(outlook)}" target="_blank" rel="noopener">${cal} Outlook</a>
      <a class="btn ghost" href="${esc(ev.url)}.ics" download="turno-psicored.ics">${cal} Otro calendario (archivo .ics)</a>
    </div>
    <p class="tiny muted mt14">Te va a avisar un día antes y una hora antes.</p>`}
  </div>
</main>
<script>
(function(){
  var ua=navigator.userAgent, ios=/iPhone|iPad|iPod|Macintosh/.test(ua), android=/Android/.test(ua);
  var rec=document.getElementById(android?'b-google':ios?'b-apple':null);
  if(rec){rec.classList.remove('ghost');rec.classList.add('rec');}
  var z=Intl.DateTimeFormat().resolvedOptions().timeZone;
  if(z && !/^America\\/(Argentina|Buenos_Aires|Cordoba)/.test(z)){
    var f=new Intl.DateTimeFormat('es',{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit',hour12:false}).format(${ev.start});
    var el=document.getElementById('local'); el.textContent='En tu horario: '+f+' h'; el.hidden=false;
  }
})();
</script>
</body></html>`;
}

function pagina404() {
  return new Response(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Turno no encontrado · Psicored</title><link rel="stylesheet" href="/assets/styles.css"></head>
<body><main style="max-width:480px;margin:0 auto;padding:40px 20px"><h1 style="font-size:28px">No encontramos este turno</h1><p class="mt10 muted">Puede que el link esté incompleto o que el turno se haya cancelado. Escribinos por WhatsApp y lo vemos.</p></main></body></html>`,
  { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex' } });
}
