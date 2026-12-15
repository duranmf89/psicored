-- Consultas que llegan desde el formulario de la web
CREATE TABLE consultas (
  id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,          -- milisegundos UTC
  name TEXT NOT NULL,
  wa TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  pais TEXT NOT NULL DEFAULT 'Argentina',
  os TEXT NOT NULL DEFAULT '',
  src TEXT NOT NULL DEFAULT '',
  para TEXT NOT NULL DEFAULT '',
  temas TEXT NOT NULL DEFAULT '[]',     -- JSON
  antes TEXT NOT NULL DEFAULT '',
  modalidad TEXT NOT NULL DEFAULT '',
  horas TEXT NOT NULL DEFAULT '[]',     -- JSON
  st TEXT NOT NULL DEFAULT 'nueva',
  note TEXT NOT NULL DEFAULT ''
);
CREATE INDEX consultas_created ON consultas(created_at DESC);

-- Equipo: psicólogas a las que Dai deriva
CREATE TABLE psicologas (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  wa TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  direccion TEXT NOT NULL DEFAULT '',   -- consultorio, para turnos presenciales
  link TEXT NOT NULL DEFAULT '',        -- videollamada, para turnos online
  dur INTEGER NOT NULL DEFAULT 50,      -- minutos por sesión
  activa INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);

-- Turnos: admisión con Dai o primera sesión con una psicóloga
CREATE TABLE turnos (
  id TEXT PRIMARY KEY,
  consulta_id TEXT NOT NULL,
  tipo TEXT NOT NULL,                   -- 'admision' | 'sesion'
  psicologa_id TEXT,
  start INTEGER NOT NULL,               -- milisegundos UTC
  dur INTEGER NOT NULL,
  modalidad TEXT NOT NULL,              -- 'online' | 'presencial'
  lugar TEXT NOT NULL DEFAULT '',
  tok_pac TEXT NOT NULL UNIQUE,         -- link del calendario para el paciente
  tok_psi TEXT UNIQUE,                  -- link del calendario para la psicóloga
  created_at INTEGER NOT NULL
);
CREATE INDEX turnos_consulta ON turnos(consulta_id);

-- Límite de intentos (formulario y login)
CREATE TABLE hits (k TEXT NOT NULL, t INTEGER NOT NULL);
CREATE INDEX hits_k ON hits(k, t);
