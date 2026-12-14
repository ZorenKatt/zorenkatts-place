# Zoren's Place

Sitio personal sin dependencias ni compilación (HTML + CSS + JavaScript) que corre en **Cloudflare Pages**.
El contenido (novedades, proyectos, libros, galería, avances, redes, biografía...) **no vive en este repositorio**: se edita
desde un panel (`/admin`) y se guarda en **Cloudflare D1** (datos) y **R2** (imágenes y PDF). Este repositorio es el código y
una plantilla con textos de guía, así que puedes clonarlo y usarlo como base de tu propia página.

Tiene dos estilos: **Moderno** (dibujos animados planos de los 2010, violeta y naranja pastel) y un **Retro años 20** secreto,
los dos con modo claro y oscuro, una mascota (gato), buzón de mensajes con moderación y un panel de administración.

## Cómo está hecho

```
public/                  lo que se publica
  index.html             cascarón de la página (las secciones se generan con JavaScript)
  novedades.html · links.html · 404.html · admin.html
  _headers · _redirects  seguridad, caché y enlaces cortos
  data/content.js        contenido base y textos de guía (plantilla)
  data/calendar.js       festivos del widget "Hoy" (las fechas propias se añaden desde el panel, sección Fechas)
  css/                   theme (colores), style (base), cartoon (moderno), retro, pet, hero, dock, sky, panel, admin
  js/                    core, boot, sections, library, hero, dock, carousel, guestbook, pet, panel, admin ...
  assets/                fuentes, favicon e imagen para redes
functions/               código de servidor (Pages Functions)
  api/contenido.js       entrega content.js mezclado con lo guardado en D1
  api/admin/*            API del panel (datos, archivos, buzón)
  api/guestbook.js · reactions.js · pet.js   buzón, reacciones y caricias
  sitemap-contenido.xml.js  mapa de novedades y proyectos publicados (el principal es public/sitemap.xml, estático)
  go/[name].js           enlaces cortos /go/github, /go/discord ... (leen la tabla de redes)
  media/[[path]].js      sirve los archivos subidos desde el panel
  novedades.xml.js       RSS de las novedades
schema.sql               tablas de D1
wrangler.toml            configuración de Cloudflare (D1 y R2)
scripts/check.mjs        revisa la sintaxis de todos los scripts (npm run check)
scripts/test.mjs         pruebas de las funciones sobre una D1 simulada (npm test)
scripts/smoke.mjs        prueba en navegador con Playwright (npm run smoke)
CHANGELOG.md             historial de cambios
```

### De dónde sale el contenido

El navegador pide `/api/contenido`: es `data/content.js` con lo guardado en D1 añadido al final. Cada lista puede salir de
`"repo"` (el archivo), `"d1"` (el panel) o `"mezcla"` (los dos). Se elige en `fuentes` de `content.js` o en el panel (Resumen).
Lo que escribes en el panel manda sobre los textos de guía de `content.js`. Si D1 falla, el sitio sigue con el archivo.
La respuesta se guarda 60 s en la caché de Cloudflare; el panel la borra al guardar.

## Poner tu propia copia en marcha

Necesitas una cuenta de Cloudflare, Node 20 o superior y este repositorio clonado.

1. **Identidad.** Edita en `public/data/content.js` el nombre de la página, tu nombre y alias. Cambia el dominio
   (`zorenkatt.pages.dev`) en `index.html`, `novedades.html`, `404.html` y `robots.txt`, y en `wrangler.toml` el nombre del proyecto.
2. **Proyecto de Pages.** En Cloudflare: Workers y Pages, Crear, **Pages**, conectar el repositorio. Directorio de salida: `public`
   (sin comando de compilación). Importante: es un proyecto de *Pages*, no un Worker.
3. **Base de datos D1.**
   ```
   npx wrangler d1 create zorenkatt-db
   ```
   Copia el `database_id` que imprime en `wrangler.toml` (**guarda el archivo antes de hacer commit**) y crea las tablas desde la carpeta del repositorio:
   ```
   npx wrangler d1 execute zorenkatt-db --remote --file=schema.sql
   ```
   El esquema es idempotente: puedes volver a aplicarlo tras cada actualización.
4. **Bucket R2** (imágenes grandes y PDF de libros).
   ```
   npx wrangler r2 bucket create zorenkatt-media
   ```
   El enlace `MEDIA` ya está en `wrangler.toml`; crea el bucket **antes** de publicar, o el despliegue fallará. Sin R2 el panel
   sigue funcionando, pero solo guarda imágenes pequeñas (en D1) y no sube PDF.
5. **Secretos** (no van en ningún archivo):
   ```
   npx wrangler pages secret put ADMIN_TOKEN --project-name <tu-proyecto>
   npx wrangler pages secret put HASH_SALT   --project-name <tu-proyecto>
   ```
   `ADMIN_TOKEN` es la contraseña de `/admin`. `HASH_SALT` es cualquier texto, para anonimizar las IP del buzón.
   Opcionales: `TURNSTILE_SECRET` (anti-spam de Cloudflare Turnstile; la clave pública va en `guestbook.turnstileSiteKey`)
   y la variable `AUTO_APPROVE = "1"` para publicar los mensajes sin revisarlos.
6. **Publica.** Cada `git push` a la rama principal despliega solo. Los secretos y los enlaces nuevos se aplican en el siguiente despliegue.
7. **Entra a `/admin`** con tu `ADMIN_TOKEN` y empieza a llenar el contenido.

Con `wrangler.toml` presente, los enlaces (D1, R2) y las variables se leen de ese archivo y el panel de Cloudflare los muestra
bloqueados; solo los secretos se gestionan desde allí o con `wrangler pages secret`.

## El panel `/admin`

Está en el mismo orden que la página:

| Sección | Qué edita |
| --- | --- |
| Inicio | Frase bajo el título, línea de estado y aviso temporal. |
| Conóceme y redes | Rol, biografía (párrafos separados por una línea en blanco), habilidades (una por línea) y tus redes con icono. |
| Novedades | Entradas con fecha; las más nuevas salen primero. Alimentan el carrusel, `/novedades` y el RSS. |
| Proyectos | Tarjetas con descripción, etiquetas, progreso y enlaces (`Texto \| URL \| icono`, uno por línea). El color lo decide la posición. |
| Libros | Portada, etiquetas y PDF (R2). |
| Galería | Imágenes con texto alternativo y leyenda; se pueden arrastrar varias a la vez. |
| Avances | Notas de la línea de tiempo, con imagen y enlace opcionales. |
| Buzón | Aprobar, ocultar o borrar mensajes. |
| Versiones · Ruta · Contacto y avisos · Archivos | Historial de versiones, tablero Ahora/Próximamente/Hecho, correo de contacto y archivos subidos. |

Cada sección trae una ayuda desplegable, pistas bajo los campos, vista previa al editar, borradores (el interruptor *Publicado*)
y flechas para ordenar. Si tienes datos en `content.js`, las listas vacías ofrecen **Traer lo del archivo** para copiarlos al panel.
Las imágenes se reducen y se pasan a WebP en el navegador antes de subirse.

### Ajustes sueltos

Se guardan en la tabla `ajustes`: `tagline`, `rol`, `estado_texto`, `estado_icono`, `acerca_texto`, `acerca_habilidades`,
`aviso_texto`, `aviso_url`, `aviso_hasta`, `contact_email`, `contact_subject` y `fuente_<lista>` (`repo`, `d1` o `mezcla`).

### Respaldo

En **Resumen** hay un botón para descargar todo lo del panel en un archivo JSON y otro para restaurarlo (reemplaza el contenido
actual, tras confirmar y descargar antes una copia). Las imágenes y PDF viven en R2 y no van dentro del archivo.

### Cargar datos en lote

Si prefieres cargar datos con SQL en vez de usar el panel, escribe un archivo `.sql` con `INSERT` sobre las tablas de `schema.sql`
y aplícalo con `wrangler d1 execute ... --file=`. Guárdalo fuera del repositorio si contiene datos personales
(`mi-contenido.sql` está en `.gitignore`).

## Buzón y mascota

- Los mensajes nuevos quedan pendientes hasta que los apruebes en `/admin`. Cada visitante puede reaccionar con corazón o calavera, una sola por mensaje.
- No se guarda la IP, solo una huella anónima para limitar el spam (un mensaje cada 30 s por persona).
- Si algo falla (sin base de datos, en local...), el buzón vuelve al modo local y la mascota no cuenta las caricias globales.

## Enlaces cortos, RSS y búsqueda

- `/go/<nombre>` redirige a la red con ese nombre (`/go/github`). `_redirects` define atajos como `/discord`. Los enlaces se cambian en el panel.
- `/novedades.xml` es el RSS de las novedades publicadas. La página también muestra un punto de "novedad nueva" que se guarda solo en el navegador.
- **Google:** el sitio trae título, descripción, datos estructurados, `robots.txt` y `sitemap.xml`. Añade tu dominio en
  Google Search Console (propiedad de prefijo de URL), verifícalo con la etiqueta `google-site-verification` de `index.html`,
  envía `sitemap.xml` y pide la indexación de la página principal. `sitemap.xml` es un archivo estático con las páginas principales y `sitemap-contenido.xml` lo genera una función con las novedades y proyectos publicados. Si cambias el dominio, actualízalo en `index.html`, `robots.txt` y `sitemap.xml`.
- Analítica sin cookies: activa Web Analytics en Cloudflare y pon el token en `analyticsToken` de `content.js`.

## Personalizar

- **Colores:** `css/theme.css` (modo claro y oscuro). El estilo moderno está en `css/cartoon.css` y el retro en `css/retro.css`.
- **Secciones:** la lista `sections` de `content.js` define el menú y el orden. Tipos: `updates`, `feed`, `projects`, `books`, `gallery`, `about`, `mailbox`, `cards`. Para un tipo nuevo: `CP.registerType("mi-tipo", function (sec, body) { ... })`.
- **Calendario del widget Hoy:** `data/calendar.js` (los festivos móviles se calculan para Colombia; ajústalo a tu país).
- **Mascota:** `js/pet.js` (poses, trucos y frases) y `css/pet.css`.
- **Estilo retro:** se desbloquea con el código Konami, cinco toques rápidos a la mascota o `?retro` en la dirección (`classic.secret` en `content.js`).
- **Rendimiento:** modo ligero y modo calmado desde el panel lateral; solo se animan `transform` y `opacity`, sin desenfoques.
- **Lector de PDF:** en escritorio se abre dentro de la página; en móvil, en una pestaña nueva.

## Desarrollo en local

```
npm run db:local   # crea las tablas en una base D1 local
npm run dev        # sirve public/ con las funciones en http://127.0.0.1:8788
npm run check      # revisa la sintaxis de todos los scripts
npm test           # pruebas de las funciones (panel, respaldo, límites, RSS, sitemap)
npm run smoke      # prueba en navegador; necesita: npm i --no-save playwright && npx playwright install chromium
```

Para probar `/admin` en local crea un archivo `.dev.vars` con `ADMIN_TOKEN=lo-que-quieras` (ya está en `.gitignore`).

## Seguridad

- `/admin` y su API exigen `ADMIN_TOKEN`; sin él, el panel queda desactivado. Los textos del buzón se escapan al mostrarse.
- `_headers` define la política de seguridad de contenido, impide incrustar la página en otras y fija la caché. Si añades un
  servicio externo (script o iframe), tendrás que permitirlo ahí.
- El buzón limita la frecuencia por IP anonimizada (hash con `HASH_SALT`).
- El panel bloquea 15 minutos tras 8 contraseñas incorrectas seguidas desde la misma conexión.

## Historial

`CHANGELOG.md` guarda todos los cambios. Versiones anteriores del sitio: V1 en pixel art (Neocities), V2 renovada, V3 con
Material Design sobre Cloudflare y V4 con los dos estilos de dibujos animados, panel y contenido en Cloudflare.
