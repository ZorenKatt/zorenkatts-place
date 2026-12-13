-- Base de datos D1 de Zoren's Place.
-- Créala y aplica este archivo (una sola vez):
--   npx wrangler d1 create zorenkatt-db
--   npx wrangler d1 execute zorenkatt-db --remote --file=schema.sql
CREATE TABLE IF NOT EXISTS guestbook (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  message     TEXT    NOT NULL,
  created_at  INTEGER NOT NULL,           -- milisegundos
  approved    INTEGER NOT NULL DEFAULT 0, -- 0 = pendiente, 1 = publicado
  ip_hash     TEXT                         -- huella anónima, solo para limitar el spam
);
CREATE INDEX IF NOT EXISTS idx_guestbook_approved ON guestbook (approved, created_at);
CREATE INDEX IF NOT EXISTS idx_guestbook_ip ON guestbook (ip_hash, created_at);

-- Reacciones del buzón: cada visitante (identificador anónimo del navegador) tiene como máximo
-- UNA reacción por mensaje: "heart" (positiva) o "skull" (negativa). Cambiar de una a otra la reemplaza.
-- Si ya tenías la base creada, aplica solo este bloque (ver README, sección Reacciones).
CREATE TABLE IF NOT EXISTS guestbook_reacts (
  message_id  INTEGER NOT NULL,
  voter       TEXT    NOT NULL,
  kind        TEXT    NOT NULL CHECK (kind IN ('heart', 'skull')),
  created_at  INTEGER NOT NULL,
  PRIMARY KEY (message_id, voter)
);
CREATE INDEX IF NOT EXISTS idx_reacts_msg ON guestbook_reacts (message_id, kind);

CREATE TABLE IF NOT EXISTS counters (
  key   TEXT PRIMARY KEY,
  value INTEGER NOT NULL DEFAULT 0
);

-- ---------------------------------------------------------------------------
-- Contenido del sitio. Se edita desde el panel /admin (o, si prefieres, desde la consola de D1).
-- La función /api/contenido lee estas tablas y las mezcla con data/content.js.
-- Si una tabla está vacía, el sitio usa lo que haya escrito en data/content.js.
-- El panel también crea las tablas que falten solo (CREATE TABLE IF NOT EXISTS): este archivo se puede
-- volver a aplicar cuando quieras, no borra nada.
-- ---------------------------------------------------------------------------

-- Novedades del slider y de la página /novedades. Lo más nuevo se ordena por fecha.
CREATE TABLE IF NOT EXISTS novedades (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha        TEXT    NOT NULL,                    -- AAAA-MM-DD; solo ordena y agrupa por mes
  titulo       TEXT    NOT NULL,
  descripcion  TEXT    NOT NULL DEFAULT '',
  categoria    TEXT    NOT NULL DEFAULT 'Sitio',    -- Sitio, Proyectos, Comunidad, Desarrollo...
  icono        TEXT    NOT NULL DEFAULT 'campaign', -- nombre de un icono de Material Symbols
  publicar_en TEXT    NOT NULL DEFAULT '',
  publicado    INTEGER NOT NULL DEFAULT 1           -- 1 = visible, 0 = borrador
);
CREATE INDEX IF NOT EXISTS idx_novedades_fecha ON novedades (publicado, fecha);

-- Avances: la línea de tiempo de la sección «Avances».
CREATE TABLE IF NOT EXISTS avances (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha         TEXT    NOT NULL,                   -- AAAA-MM-DD
  titulo        TEXT,
  texto         TEXT    NOT NULL,
  etiqueta      TEXT,                               -- Escritura, Código, Arte, Audio...
  proyecto      TEXT,                               -- id de un proyecto (opcional)
  imagen        TEXT,                               -- ruta, por ejemplo assets/avances/boceto.png
  imagen_alt    TEXT,
  enlace_texto  TEXT,
  enlace_url    TEXT,
  publicar_en TEXT    NOT NULL DEFAULT '',
  publicado     INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_avances_fecha ON avances (publicado, fecha);

-- Ruta: lo que estoy haciendo, lo que sigue y lo ya hecho.
CREATE TABLE IF NOT EXISTS ruta (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo      TEXT    NOT NULL CHECK (tipo IN ('ahora', 'siguiente', 'hecho')),
  texto     TEXT    NOT NULL,
  progreso  INTEGER NOT NULL DEFAULT 0,             -- 0 a 100 (se ignora en 'hecho')
  orden     INTEGER NOT NULL DEFAULT 0,             -- menor = primero
  publicado INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_ruta_tipo ON ruta (publicado, tipo, orden);

-- Ajustes sueltos: clave y valor. Claves usadas: estado_texto, estado_icono.
CREATE TABLE IF NOT EXISTS ajustes (
  clave  TEXT PRIMARY KEY,
  valor  TEXT NOT NULL
);

-- Galería de dibujos. 'src' es la ruta de la imagen (por ejemplo /media/12/dibujo.webp).
CREATE TABLE IF NOT EXISTS galeria (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  src        TEXT    NOT NULL,
  alt        TEXT    NOT NULL DEFAULT '',            -- descripción para lectores de pantalla
  leyenda    TEXT    NOT NULL DEFAULT '',
  orden      INTEGER NOT NULL DEFAULT 0,
  publicar_en TEXT    NOT NULL DEFAULT '',
  publicado  INTEGER NOT NULL DEFAULT 1
);

-- Libros. 'archivo' es el PDF y 'portada' la imagen; 'etiquetas' va separado por comas.
CREATE TABLE IF NOT EXISTS libros (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  slug         TEXT    NOT NULL DEFAULT '',
  titulo       TEXT    NOT NULL,
  subtitulo    TEXT    NOT NULL DEFAULT '',
  descripcion  TEXT    NOT NULL DEFAULT '',
  estado       TEXT    NOT NULL DEFAULT '',
  anio         INTEGER,
  etiquetas    TEXT    NOT NULL DEFAULT '',
  portada      TEXT    NOT NULL DEFAULT '',
  archivo      TEXT    NOT NULL DEFAULT '',
  paginas      INTEGER,
  orden        INTEGER NOT NULL DEFAULT 0,
  publicar_en TEXT    NOT NULL DEFAULT '',
  publicado    INTEGER NOT NULL DEFAULT 1
);

-- Archivos subidos desde el panel (con R2 solo se guarda aquí la referencia).
CREATE TABLE IF NOT EXISTS archivos (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre   TEXT    NOT NULL,
  tipo     TEXT    NOT NULL,
  tam      INTEGER NOT NULL DEFAULT 0,
  creado   INTEGER NOT NULL,
  almacen  TEXT    NOT NULL DEFAULT 'd1',            -- 'r2' o 'd1'
  clave    TEXT,                                     -- clave del objeto en R2
  datos    TEXT                                      -- base64, solo sin R2
);

-- Proyectos. El color de cada tarjeta lo pone la página (paleta fija, por posición).
-- 'enlaces': una línea por enlace con el formato   Texto | URL | icono (opcional)
-- 'etiquetas': separadas por comas.
CREATE TABLE IF NOT EXISTS proyectos (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  slug               TEXT    NOT NULL DEFAULT '',    -- identificador corto; se genera solo si lo dejas vacío
  titulo             TEXT    NOT NULL,
  icono              TEXT    NOT NULL DEFAULT 'pets',
  categoria          TEXT    NOT NULL DEFAULT '',    -- Código, Escritura, Audio, Videojuegos...
  descripcion        TEXT    NOT NULL DEFAULT '',    -- la frase corta de la tarjeta
  descripcion_larga  TEXT    NOT NULL DEFAULT '',    -- el texto del detalle
  etiquetas          TEXT    NOT NULL DEFAULT '',
  estado             TEXT    NOT NULL DEFAULT '',    -- Activo, En pausa, Archivado...
  actualizado        TEXT    NOT NULL DEFAULT '',    -- texto libre, por ejemplo "Diciembre 2026"
  progreso           INTEGER,                        -- 0 a 100 (opcional)
  enlaces            TEXT    NOT NULL DEFAULT '',
  orden              INTEGER NOT NULL DEFAULT 0,
  publicar_en TEXT    NOT NULL DEFAULT '',
  publicado          INTEGER NOT NULL DEFAULT 1
);

-- Redes sociales (aparecen en Conóceme, en el pie de página, en /links y en el panel lateral).
CREATE TABLE IF NOT EXISTS redes (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre     TEXT    NOT NULL,
  url        TEXT    NOT NULL,
  icono      TEXT    NOT NULL DEFAULT 'link',
  nota       TEXT    NOT NULL DEFAULT '',
  orden      INTEGER NOT NULL DEFAULT 0,
  publicado  INTEGER NOT NULL DEFAULT 1
);

-- Versiones de la página (el menú desplegable de Avances).
-- 'detalle': una línea por punto, con el formato   V4 | Descripción   (o solo la descripción).
CREATE TABLE IF NOT EXISTS versiones (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  version    TEXT    NOT NULL,                       -- V4
  nombre     TEXT    NOT NULL,
  cuando     TEXT    NOT NULL DEFAULT '',
  actual     INTEGER NOT NULL DEFAULT 0,             -- 1 = la versión en uso
  detalle    TEXT    NOT NULL DEFAULT '',
  orden      INTEGER NOT NULL DEFAULT 0,             -- menor = primero (las más nuevas arriba)
  publicado  INTEGER NOT NULL DEFAULT 1
);

-- Intentos fallidos de entrada al panel (límite: 8 cada 15 minutos por visitante). Se limpia sola.
CREATE TABLE IF NOT EXISTS login_fallos (
  ip_hash TEXT    NOT NULL,
  t       INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_login_fallos ON login_fallos (ip_hash, t);

-- Límite de frecuencia de caricias y reacciones (se crea sola al usarse; se limpia cada hora).
CREATE TABLE IF NOT EXISTS limites (
  ip_hash TEXT    NOT NULL,
  accion  TEXT    NOT NULL,
  t       INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_limites ON limites (ip_hash, accion, t);

-- Fechas propias del calendario del inicio (cumpleaños, aniversarios...). anio = 0: se repite cada año.
CREATE TABLE IF NOT EXISTS fechas (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  mes       INTEGER NOT NULL,
  dia       INTEGER NOT NULL,
  anio      INTEGER NOT NULL DEFAULT 0,
  nombre    TEXT    NOT NULL,
  tipo      TEXT    NOT NULL DEFAULT 'personal',
  icono     TEXT    NOT NULL DEFAULT 'celebration',
  publicado INTEGER NOT NULL DEFAULT 1
);

-- Papelera: lo borrado desde el panel se guarda 30 días por si hay que deshacerlo.
CREATE TABLE IF NOT EXISTS papelera (
  id     INTEGER PRIMARY KEY AUTOINCREMENT,
  tabla  TEXT    NOT NULL,
  fila   TEXT    NOT NULL,
  borrado INTEGER NOT NULL
);

-- Estadísticas anónimas (sin cookies ni IP): visitas por día y página, y visitantes únicos del día.
CREATE TABLE IF NOT EXISTS visitas (dia TEXT NOT NULL, ruta TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (dia, ruta));
CREATE TABLE IF NOT EXISTS visitantes (dia TEXT NOT NULL, h TEXT NOT NULL, PRIMARY KEY (dia, h));
