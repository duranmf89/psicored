-- Perfil público de cada psicóloga, para el carrusel del inicio
ALTER TABLE psicologas ADD COLUMN bio TEXT NOT NULL DEFAULT '';          -- texto de presentación
ALTER TABLE psicologas ADD COLUMN esp TEXT NOT NULL DEFAULT '';          -- especialidades, ej. "Adolescentes · Parejas"
ALTER TABLE psicologas ADD COLUMN publica INTEGER NOT NULL DEFAULT 1;    -- 1 = se muestra en el inicio
ALTER TABLE psicologas ADD COLUMN orden INTEGER NOT NULL DEFAULT 0;
ALTER TABLE psicologas ADD COLUMN foto_v INTEGER NOT NULL DEFAULT 0;     -- 0 = sin foto; si no, versión de la foto

CREATE TABLE fotos (
  id TEXT PRIMARY KEY,                  -- id de la psicóloga
  data BLOB NOT NULL,                   -- JPEG cuadrado, ya achicado en el navegador
  updated_at INTEGER NOT NULL
);
