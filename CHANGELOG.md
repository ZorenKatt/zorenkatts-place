# Historial de cambios — Zoren's Place

## v4.14.3

- robots.txt: se permite `/api/contenido`. Es el script que carga el contenido publico de la pagina y Google lo tenia bloqueado, asi que veia la pagina sin ese contenido.

## v4.14.2

- El apple-touch-icon (`icon-180.png`) tenia la cara del gato y Google la usaba como icono; ahora es la huella, igual que el resto.
- Todas las paginas (inicio, 404, links, novedades, admin y las generadas por el servidor) declaran el mismo conjunto de iconos.

## v4.14.1

- Mapa del sitio: `sitemap.xml` vuelve a ser un archivo estatico con las paginas principales (Google no lograba leer el generado por funcion). Las novedades y proyectos publicados salen en `sitemap-contenido.xml`; ambos estan en `robots.txt`.

## v4.14.0

- Fase 4. Gato Runner: juego de carrera en pixel art al estilo del dinosaurio de Chrome, con el gato como protagonista (tecla G o menu de la mascota). Cajas, perros y pajaros como obstaculos, velocidad que sube poco a poco, fondos que cambian de color con la puntuacion siguiendo la paleta de la pagina (dia y noche) y tres trofeos en los logros (100, 300 y 600 puntos).
- Mascota: de noche se duerme antes y mas; avisa cuando cambia el momento del dia. Se puede lanzar con velocidad: rebota en los bordes, da vueltas y se marea con un golpe fuerte; tiene vertigo si la subes mucho. Tres logros nuevos.
- Limpieza: reacciones duplicadas a las secciones, truco de estornudo sin registrar y reglas repetidas en el CSS.
- Animaciones: la entrada escalonada de las tarjetas vuelve a funcionar en el estilo moderno y el retro; transicion suave entre paginas donde el navegador lo permite.
- Panel: el menu lateral se desliza por si solo cuando no cabe en pantallas bajas.
- Datos para buscadores: Instagram y Facebook en el perfil y nombres alternativos (Zoren, ZorenKatt, Zoren Katt, ZorenCat). El mapa del sitio declara el XML con salto de linea.

## v4.13.0

- Fase 3, parte 2: pagina `/ahora` ("Ahora mismo") que se escribe desde el panel (Inicio > Ahora mismo); buscador `/buscar` (novedades, proyectos, libros y avances publicados; funciona sin JavaScript); modo lectura con tamano de letra en las paginas de novedad y proyecto.
- Enlaces a Ahora mismo, Buscar y RSS en el pie de pagina; el sitio declara su buscador a los motores de busqueda.

## v4.12.0

- Fase 3, parte 1: cada novedad tiene su pagina (`/novedad/<id>`) y cada proyecto la suya (`/proyecto/<nombre>`), con titulo, descripcion y vista previa propios al compartir. Los proyectos se enlazan desde su ventana; el RSS y el mapa del sitio apuntan a las paginas nuevas.
- Datos estructurados (schema.org): libros y proyectos publicados en la portada, y articulo en cada novedad.
- Nueva imagen para compartir (la anterior ya no sirve) y etiqueta `twitter:image`.

## v4.11.0

- Estadisticas anonimas en el panel: visitas por dia, visitantes unicos del dia, paginas mas vistas y caricias. Sin cookies, sin guardar la IP y respetando "No rastrear"; las visitas desde el navegador del panel no se cuentan.
- Copias automaticas en R2: al abrir el panel se crea una copia si la ultima tiene mas de 7 dias (se conservan 10). Desde el Resumen se pueden crear, descargar, restaurar y borrar.
- Galeria: orden arrastrando las imagenes y boton Recortar (proporcion, zoom y posicion) al editar una imagen.

## v4.10.0

- Publicación programada: novedades, avances, galería, libros y proyectos tienen "Publicar el"; se mantienen ocultos hasta ese día (feed y sitemap incluidos). Ajuste de huso horario.
- Papelera de 30 días: borrar guarda una copia, con botón "Deshacer" y pantalla Papelera para recuperar o vaciar.
- Duplicar elementos y enlace "Ver en el sitio" en cada lista del panel.
- Las bases anteriores se actualizan solas (columna `publicar_en`).

## v4.9.0
- **Pruebas automáticas:** `npm test` prueba el panel, el respaldo, los límites de frecuencia, el RSS y el sitemap sobre una base D1 simulada; `npm run smoke` abre la página y el panel en un navegador (carga sin errores, sin desbordes y el botón Guardar guarda). El CI las ejecuta en cada push.
- **Accesibilidad:** revisión automática con axe en claro, oscuro y clásico: se corrigen contrastes (botón Conóceme, menú activo del estilo clásico, textos del pie, tarjetas del hero, ventana de bienvenida, ajustes y logo del panel) y se añade el área principal a la página de novedades.
- **CSS:** se retiran reglas y animaciones sin uso (unos 2,6 KB); el aspecto no cambia.
- **Seguridad menor:** el buzón admite 5 mensajes por hora por visitante y deja de aceptar nuevos si hay 300 sin revisar.

## v4.8.3
- El gatito dormido de las secciones vacías ahora es siamés como la mascota: orejas, cola y patita oscuras, sin rayas.
- El nombre del pie de página usa los mismos colores que el logo de arriba y va sobre una pegatina (borde de troquelado, sombra plana, esquina despegada), en claro y oscuro y en el estilo clásico.

## v4.8.2
- **Corrección en el panel:** el botón "Guardar" de las ventanas de edición (Novedades, Proyectos, Libros, Galería, Redes, Fechas...) no hacía nada al pulsarlo; solo guardaba con Enter dentro de un campo. Ahora guarda con el botón, con Enter y con Ctrl+Enter.

## v4.8.1
- En los datos estructurados del `index.html` (lo que lee Google) se quita Steam; quedan GitHub, TikTok y YouTube. El resto de redes y enlaces vive únicamente en el panel.
- Se limpian del historial de cambios nombres de perfiles y redes.

## v4.8.0
- **Fechas en el panel:** nueva sección "Fechas" para cumpleaños, aniversarios y días que quieras recordar. Se muestran en la tarjeta Hoy del inicio junto a los festivos; pueden repetirse cada año o valer solo para un año. Tabla `fechas` (se crea sola y está en `schema.sql`); entra también en el respaldo.
- Se retira `sw.js` (el navegador desinstala solo cualquier service worker viejo al no encontrarlo) y las reglas del CSP para manifiesto y service worker.

## v4.7.0
- **Límite de frecuencia** en las caricias (40 por minuto) y en las reacciones del buzón (30 por minuto) por visitante anónimo; tabla `limites`, que se crea y limpia sola.
- **`sitemap.xml` dinámico** con la fecha de la última novedad y la página de redes.
- **Respaldo** ya no falla si aún no existe la tabla del buzón.
- Nombres más claros: `v37.js` pasa a `interfaz.js`, `extras.js` a `sitio.js`, `extras2.js` a `mascota-extras.js` y `original.css` a `gato.css`.

## v4.6.1
- Limpieza del repositorio: se quita un archivo suelto en la raíz (salida de un `git diff` pegada por error), se regenera `package-lock.json` (tenía el nombre y la versión antiguos) y se retira un dato personal del historial de cambios.

## v4.6.0
- **Respaldo desde el panel (Resumen):** "Descargar respaldo" guarda en un archivo JSON todas las listas, los ajustes, el buzón y la lista de archivos. "Restaurar desde archivo" lo devuelve al panel: valida el archivo, descarga antes una copia de lo actual y pide confirmación. Los archivos de R2 no viajan en el respaldo, solo se recuerdan.
- **Límite de intentos en el panel:** 8 contraseñas incorrectas en 15 minutos bloquean la entrada desde esa conexión (error 429) durante ese tiempo. Se guarda un hash anónimo en la tabla `login_fallos`, que se limpia sola.
- Instrucciones de R2 del Resumen actualizadas (bucket `zorenkatt-media`, enlace en `wrangler.toml`).

## v4.5.0
- **El repositorio ahora es una plantilla:** `data/content.js` solo trae textos de guía (formato de la biografía, habilidades, listas) y el enlace a GitHub. Redes, biografía, novedades, libros y proyectos se escriben desde el panel y viven en Cloudflare. Se quitan del repositorio el SQL de carga de datos y su generador, y tres fechas personales del calendario.
- **Enlaces cortos desde el panel:** `/go/<nombre>` redirige a la red con ese nombre (tabla de redes); `/discord`, `/github`... apuntan ahí.
- **R2:** enlace `MEDIA` en `wrangler.toml` (bucket `zorenkatt-media`; créalo antes de publicar).
- **README** reescrito: puesta en marcha, panel, fuentes del contenido, enlaces cortos, Google y personalización.
- **Comentarios del código** reducidos a una línea útil por archivo.

## v4.4.0
- **Buzón:** las notas vuelven a tener sus tres colores pastel (lila, durazno y mantequilla) con buen contraste en claro y oscuro. Antes solo se coloreaban cuando había tres o más mensajes (el bucle); con uno o dos se mezclaban con el fondo. Entrada escalonada de las notas.
- **Ya no es una app instalable (PWA):** se quitan el manifiesto, los iconos de instalación, el botón Instalar y el logro "De casa". `sw.js` queda como un service worker de retirada que borra las copias guardadas de quien ya la tenía instalada (se puede eliminar en unas semanas).
- **Panel rápido:** Compartir, Copiar el enlace y Novedades (copia el enlace RSS).
- **RSS** en `/novedades.xml` con las novedades publicadas en el panel.
- **Punto de novedad nueva** junto a Novedades cuando hay una que aún no has visto (se guarda solo en tu navegador).
- **Mascota:** curiosidad al pasar el cursor por encima (orejas atentas), ronroneo si el cursor se queda, susto si el cursor llega muy rápido, ladeo de cabeza al tocar la pantalla cerca.

## v4.3.0
- **Panel reorganizado en el orden de la página:** Inicio, Conóceme y redes, Novedades, Proyectos, Libros, Galería, Avances y Buzón; aparte, Versiones, Ruta, Contacto y avisos y Archivos.
- **Proyectos, Redes y Versiones** ya se editan desde el panel (agregar, editar, ocultar, borrar y ordenar con flechas). El color de cada proyecto lo decide su posición, y la lista lo muestra.
- **Ayuda en cada sección** (desplegable "Cómo funciona"), pistas bajo los campos y **vista previa** al editar novedades, proyectos, libros, redes y versiones.
- **Inicio** reúne la frase de portada, el estado y el aviso temporal. **Conóceme** reúne el rol, la biografía, las habilidades y las redes.
- Listas vacías con botón "Traer lo del archivo" para copiar lo que aún vive en `content.js`.
- Textos con género correcto ("Nuevo proyecto", "Nueva red") y menú móvil sin títulos de grupo.

## v4.2.0
- **Contenido en Cloudflare (fase 2):** tablas nuevas `proyectos`, `redes` y `versiones` y ajuste `rol`; el sitio las lee desde D1 y, si están vacías, usa `data/content.js`.
- **API del panel:** `/api/admin/data` ya sabe guardar, ordenar, ocultar y borrar proyectos, redes y versiones. El identificador de un proyecto nuevo se genera solo; las URL se validan.
- **Altas más seguras:** un registro nuevo sin la marca de publicado queda publicado, y un orden vacío usa el valor por defecto.
- **Esquema:** `schema.sql` ahora incluye todas las tablas (galería, libros y archivos también) y se puede repetir sin borrar nada.
- **`datos-iniciales.sql`:** redes, el proyecto de la página y la versión V4, solo en tablas vacías.

## v4.1.1
- **Nombre:** el sitio pasa a llamarse Zoren's Place (Zoren en violeta o naranja y Place en el color contrario). El nombre de usuario es Zoren y ZorenKatt queda como marca completa y en los usuarios de las redes.
- **Mascota:** la mascota se llama Zoren; se presenta la primera vez.

## v4.1.0
- **Nueva marca:** la página pasa a llamarse ZorenKatt's Place; alias ZorenKatt en lugar de CopyCat; enlaces actualizados; dominio zorenkatt.pages.dev.
- **Sin videojuego:** se quita Nueve Vidas de la página (subpágina, motor, niveles, atajos, logros y menciones). El juego pasa a ser un proyecto aparte.
- **Página 404 nueva:** estilo moderno en claro y oscuro (siempre moderno), con el gato asomado en una caja y sin enlace al juego.
- **Google:** título y descripción nuevos, datos estructurados (WebSite y Person), iconos PNG e ICO (48 y 96 px) además del SVG, etiquetas de vista previa al día y canonical en novedades.
- **Base de datos:** el nombre pasa a zorenkatt-db en los comandos y la documentación.
- **Limpieza:** claves repetidas en el módulo de ajustes del panel.

## v4.0.6
- **Fondo de las secciones:** quitado el patrón de dibujos que se había colado en todo el fondo; esa decoración vive solo en el buzón y el pie de página.
- **Pie de página:** naranja en el modo claro y violeta en el oscuro, con el patrón desordenado solo dentro del pie.
- **Mensajes del buzón:** siguen avanzando solos, pero al pasar el ratón, tocar o girar la rueda se detienen y se pueden subir o bajar a voluntad; retoman solos unos segundos después.
- **Menú de versiones:** sigue el tema (violeta y naranja en oscuro, amarillo en claro).
- **Subpágina de novedades:** ahora usa el mismo estilo (modo claro, oscuro y retro).
- **Mascota:** nuevos trucos (baile y salto) y reacciones al tablón de mensajes, al menú de versiones, a las reacciones y al desplazamiento rápido.

## v4.0.5
- **Proyectos:** el pizarrón y las notas usan ahora los colores de acento de la página (naranja con marco violeta en claro, violeta con marco naranja en oscuro). Título, etiqueta y filtros legibles en ambos temas.
- **Buzón y pie de página:** el patrón de dibujos es más grande y desordenado, con figuras de distintos tamaños e inclinaciones.
- **Secciones:** formas planas suaves de fondo en las secciones sin banda (el fondo general no cambia) y transiciones más suaves.
- **Gatito dormido:** las zzz se ven siempre, también en Avances.
- **Mascota:** bosteza, asiente y olfatea; reacciona al llegar a cada sección, al usar los filtros, al enviar un mensaje y al llegar al pie de página.

## v4.0.4
- **Proyectos como pizarrón:** fondo de pizarra con marco de madera y cada proyecto como una nota de papel de color con su chincheta, ligeramente inclinada (modo moderno, claro y oscuro).
- **Galería** sin fondo de banda, igual que Avances.
- **Buzón** con marco de sobre de correo aéreo y patrón plano de corazones, sobres y huellas.
- **Pie de página** en bloque de color con borde festoneado y patrón de estrellas y huellas.

## v4.0.3
- **Sin destellos:** fuera las chispas y la estrella fugaz del cielo, el brillo que seguía al puntero sobre las tarjetas y las manchas de color difuminadas detrás de cada sección.
- **Color sólido:** las secciones, las portadas de libros generadas, el interruptor de tema, el sol y los estados vacíos pasan a color plano, sin degradados ni mezclas translúcidas. Las únicas transparencias que se mantienen son las de las novedades que pierden el foco y los mensajes que flotan al fondo del inicio.
- **Resalte al pasar el puntero:** las tarjetas de proyectos y secciones se levantan con sombra sólida, sin aro luminoso.
- **Menú de bienvenida en móvil:** ahora queda centrado y con esquinas redondeadas.

## v4.0.2
- **Temporadas retiradas por completo (por ahora):** sin escenografía, adornos, disfraces de la mascota, cumpleaños en el pie ni cambios de color por fecha. La página queda como la versión base; se volverán a plantear más adelante.
- **Calendario con fechas especiales:** se conserva el widget Hoy con las pestañas Mes y Pronto, ahora con los festivos de Colombia (los móviles se calculan solos) y fechas internacionales y personales. No cambia el aspecto de la página.
- **Reacciones del buzón:** solo dos, corazón y calavera; una por visitante y mensaje (elegir una quita la otra). Se guardan en D1 (`guestbook_reacts`, `/api/reactions`). Hay que reaplicar `schema.sql` (ver README).
- **Logo:** en el estilo moderno siempre lleva los dos colores (violeta y naranja), también en la barra superior y el pie.
- **Estilo clásico más tranquilo:** sin alfileres, sin líneas que "hierven", sin notas que se inclinan, sin goteo de tinta, sin letras que caen, sin carita en el sol y la luna, rayas de película quietas y menos grano.
- **Contraste en modo oscuro (moderno):** tarjeta "Jugar" del panel, hora de los mensajes en tarjetas de color, marcador de los títulos, puntos del carrusel, "Detalles" en claro, fecha del widget en clásico oscuro.
- **Versiones de la página:** el menú ahora tiene scroll, no se corta y el clic ya no lo cierra al abrirse con ratón.
- **Rendimiento:** fuera los desenfoques de la barra superior y del dock, el filtro de sombra de la mascota y el movimiento del cielo al hacer scroll.
- **Arreglo:** el globo de texto, los corazones y los zzz de la mascota habían perdido su estilo.

## v4.0.1
- **Estilo "diario" en el moderno:** el widget Hoy es una nota adhesiva con renglones, cinta y esquina doblada; las tarjetas de Explora llevan cinta y giro leve; las tarjetas de papel tienen esquina doblada; títulos con marcador; los mensajes del buzón son notas con cinta; menús como papelitos.
- **Temporadas sin cambiar la paleta:** se conservan el violeta y el naranja; cada temporada añade solo decoración (escenografía, cielo, adornos sobre tarjetas, banderines) y un brillo suave de su color en el widget y la marca. Se eliminó el CSS de paletas por temporada.
- **Mascota:** reacciona a las secciones, a la temporada, al cambio de estilo, a las reacciones del buzón, al volver a la pestaña, al aburrimiento y a la hora; trucos nuevos (estornudo, salto); el menú suma "Contar un chiste" y "Pedir un consejo".
- **Menús:** menú contextual (clic derecho o pulsación larga) en mensajes, tarjetas de Explora y proyectos; "Redes" ahora es un desplegable en el pie.
- **Íconos:** trazo grueso y redondeado en el moderno; de tinta en el retro.
- **Mascota de temporada:** en Halloween el gato lleva una calabaza como cabeza; en Navidad, gorro; y el resto de fechas conservan su accesorio. Gatos con gorro y de silueta en las escenas de Navidad y Halloween.
- **Arreglos:** texto oscuro sobre fondo oscuro en las tarjetas de Novedades (modo oscuro); el interruptor de modo oscuro del menú de bienvenida ahora se mueve al instante.

## v4.0.0
Lanzamiento oficial de la Versión 4: rediseño total de la misma página con dos estilos.
- **Paleta violeta y naranja en tonos pastel** (como Steven Universe, Hora de Aventura y Gravity Falls): claro = domina el naranja cálido; oscuro = domina el violeta. Logo y nombre mezclan ambos colores.
- **Tipografía cartoon** (Londrina Solid) en títulos, botones y menús; Fredoka en el texto.
- **Fondos con vida:** cielo plano con sol, luna con cráteres, estrellas, nubes y aves de trazo simple (moderno) o ilustradas al estilo años 20 (retro). Colinas sin bordes superpuestos.
- **Interruptor claro/oscuro nuevo:** cielo de dibujos animados con un gatito (sol y luna con orejas); en retro, lente de proyector con carita.
- **Reacciones** bajo cada mensaje del buzón (se guardan en este navegador), con chispas al pulsar.
- **Temporadas con más impacto:** escenografía propia al pie (nieve y pinos, cementerio y calabazas, ciudad de Año Nuevo, regalos, corazones, arcoíris, gatos, casita de perro, vela), cielo propio, nieve, baba, confeti o arcoíris sobre las tarjetas y banderines.
- **Ruta se retira como sección:** las versiones (V1 a V4) pasan a un botón arriba de Avances.
- **Retro:** alfileres en las tarjetas, notas clavadas, sol y luna con cara, nubes y aves de los años 20.
- **Panel de administración** rediseñado con la interfaz V4.
- **Sin transparencias** en barras y tarjetas.

- **Moderno:** dibujo animado plano de los 2010 (Steven Universe, Hora de Aventura, Gravity Falls): colores suaves, buen contraste, casi sin bordes, formas redondeadas, subrayados ondulados y sombras de "repisa". Con temporadas y decoración.
- **Retro años 20 (secreto):** Mickey Mouse temprano, Betty Boop y un toque de la Pantera Rosa, con la paleta y el aire de Bendy and the Ink Machine / MOUSE: P.I. For Hire: papel sepia, tinta, un rojo, línea que "hierve", goteo de tinta, cartelas de título, claqueta en el widget y grano de película. Se desbloquea con 5 toques a la mascota o el código Konami y entonces aparece el interruptor Moderno/Retro. Sin temporadas.
- **Transiciones de cortinilla:** gota/mancha (moderno), iris (retro) y telón entre estilos.
- **Inicio:** título con animación de entrada, widget Hoy rediseñado, mensajes recientes flotando semitransparentes; se quitó la presentación (queda "Conóceme").
- **Buzón:** solo nombre y mensaje; los mensajes recientes en bucle con animación según el estilo.
- **Ruta:** un único botón de versiones (V1 a V4) con menú desplegable.
- **Redes:** X se reemplaza por Threads.
- **Se quitaron** todos los destellos (lens flare), temas personalizados, paletas y la versión pixel art.
- **Mascota:** gato siamés pequeño con más trucos y menú propio.
- **Menú de bienvenida** en la primera visita (decoración, claro/oscuro, animaciones, tamaño).
- **Rendimiento (base Firefox móvil):** sin blur/backdrop-filter, animaciones solo de transform/opacity, CSS del estilo retro cargado solo si se usa, `content-visibility` en secciones; caché `cp-v13`.
- Pendiente a futuro: el juego web será el proyecto principal; posible cambio de nombre a "Copy's Treasure".

## v3.7.0 (pre-lanzamiento)
Paquete grande para probar y corregir antes de la versión 4 (lavado de cara completo).
- **Interruptor de tema animado:** deslizador con cielo (nubes de día, estrellas de noche), sol y luna con resorte; accesible (`role="switch"`) y con versión pixelada en la clásica.
- **Color libre:** selector circular en Apariencia que genera una paleta Material completa desde cualquier color.
- **Acento sobre las temporadas:** el color elegido (paleta o libre) tiñe los acentos incluso en temporada; fondos y adornos siguen siendo de la temporada. Corrige el error por el que el selector no hacía nada (la hoja de temporadas, cargada bajo demanda, ganaba por orden).
- **Intensidad de temporadas** (Suave, Normal, Intensa) en Animaciones y rendimiento.
- **Cat Runner:** peces con puntos y combos, salto corto o largo según cuánto mantengas la tecla, agacharse tocando la parte baja en móvil, pausa con P, polvo al correr y aterrizar, destello cada 100 puntos y aviso de nuevo récord.
- **Detalles:** Ctrl+K abre el buscador, brillo suave que sigue al cursor en las tarjetas (solo escritorio, apagado en modo ligero y con reducir animaciones) y tarjeta de correo en el buzón para mensajes importantes (se muestra al poner `contact.email` en `content.js`).
- **Contenido en el repositorio:** durante el desarrollo de la 3.7, novedades, ruta y estado salen de `content.js` (`fuentes` en `content.js`; la función `/api/contenido` lo respeta). Los avances siguen en D1.
- **Proyectos:** KAT Bot archivado, «El Príncipe de Berlín» en pausa indefinida y Copy's Treasure descontinuado; Copy's Place es el proyecto principal.
- Caché de la PWA `cp-v11`.

## v3.6.1 — Retoques en móvil y temporadas más suaves
- **«Explora» en móvil:** tarjetas apiladas de 2 en 2 (antes, una tira horizontal).
- **Menú lateral:** espacio entre el buscador y las pestañas.
- **Temporadas:** cerca de un 25 % menos de efectos (nieve, globos, corazones, destellos, luciérnagas, fuegos artificiales y confeti), más lentos y con menos opacidad.
- Se quitaron del repositorio los archivos de parche (`cp-*.patch`) y `actualizacion-v4.sql`. Caché de la PWA `cp-v10`.

## v3.6.0 — Secciones compactas, destello en claro y tipografía serif
- **Nuevo orden:** Inicio, Novedades, Proyectos, Libros, Galería, Avances, Ruta, Acerca de y Buzón (menú, dock y atajos lo siguen solos).
- **Acerca de** pasa a una tarjeta compacta con botón «Conóceme»: la biografía, habilidades y redes se abren en una mini ventana.
- **Menos espacio vacío:** secciones y cabeceras más compactas, y estados vacíos en horizontal.
- **Destello en modo claro:** luz de color que entra por las esquinas, a juego con el del modo oscuro (versión ligera en modo ligero).
- **Tipografía serif (Fraunces)** en el título del inicio, los títulos de sección y los diálogos; la clásica mantiene su pixel art.
- Caché de la PWA `cp-v9`.

## v3.5.0 — Menú ordenado, contenido en Cloudflare y modo ligero
- **Menú lateral rediseñado:** accesos rápidos (Jugar, Instalar, Compartir) y secciones plegables con animación (Apariencia, Animaciones y rendimiento, Encuéntrame). Nada queda apilado: cada grupo se abre al tocarlo.
- **Interruptores animados** (pista con relleno, pulgar con resorte y marca de confirmación). Los widgets y opciones extra aparecen solo al tocar, deslizar o pasar el cursor.
- **Modo ligero** (automático en pantallas estrechas, con ahorro de datos o poco hardware; se puede cambiar a mano): menos partículas y efectos. «Reducir animaciones» se activa solo si el sistema lo pide (`prefers-reduced-motion`).
- **Carga diferida:** la versión clásica, las temporadas, el juego y la mascota alterna se descargan solo cuando se usan. Las animaciones del inicio se pausan fuera de pantalla.
- **Dock solo en móvil:** en escritorio se quita porque la barra superior ya hace de guía.
- **Novedades y datos vivos desde Cloudflare:** la función `/api/contenido` mezcla `content.js` con las tablas D1 `novedades`, `avances`, `ruta` y `ajustes`. Se editan desde el panel de Cloudflare (D1 → Console) sin tocar el repositorio ni volver a publicar. Caché de 60 s; Ctrl+Shift+R la salta. Si D1 falla, se sirve `content.js` tal cual.
- **Proyecto:** `package.json` con scripts (`dev`, `db:local`, `db:remote`, `check`), `scripts/check.mjs`, CI en Node 24, `.gitignore`, sin `package-lock.json`. Se quitaron los emojis del código y la documentación.
- Caché de la PWA `cp-v8`.

## v3.4.1 — 24 de octubre de 2026 · Caricias bien contadas
- El contador global de caricias ya no pierde las caricias rápidas: se juntan y se mandan en lote (máximo 25 por envío) y la tarjeta «Hoy» se actualiza al instante. Antes solo contaba una cada 4 segundos.
- La tarjeta «Hoy» ya no parpadea entre tu cifra y la del mundo (muestra «…» hasta tener el total).

## v3.4 — 16 de octubre de 2026 · Lanzamiento público de la V3
- **Título «Copy's Place V3»** (pestaña, PWA, vista previa) y una insignia V3 en el panel.
- **Panel lateral:** buscador fijo arriba; pestañas *Más* (juego, instalar, compartir, ajustes y redes al final), *Para ti* (sigue donde lo dejaste —historial local—, últimas novedades, recién actualizado, atajos) y *Tú*. Se quitó la encuesta «Tú decides» y el enlace RSS.
- **Novedades:** en la portada solo las 5 últimas; el resto, en la subpágina `/novedades` (con buscador).
- **Ruta:** versiones en islas V3 (actual), V2 y V1.
- **Proyectos:** «El Príncipe de Berlín» (en edición y corrección, pronto a publicar; también en Libros) y «Copy's Place V3» (pronto en GitHub).
- **Cat Runner** idéntico al dino de Chrome: sin botones; salta tocando o con Espacio/↑ y se agacha con ↓.
- **Cuentas regresivas solo en su época:** octubre → mi cumpleaños; diciembre → Navidad y luego Año Nuevo; junio → aniversario de la página (23 de junio de 2025). El resto del año no aparece ninguna.
- **Temporadas nuevas** (`data/calendar.js`): *Lanzamiento* (16–18 oct de 2026, con fuegos artificiales), *Aniversario* (23 de junio), *Día del Perro* (26 de agosto: el gato del inicio y la mascota pasan a ser golden retrievers, `js/dog.js`) y *San Valentín* con el gato y el perro juntos.
- **Dock** sin el botón «Inicio» (queda el botón de subir). **Explora** en móvil: dos columnas, más compacto. **Versión clásica:** animaciones al doble de velocidad.
- Caché de la PWA `cp-v7`. Se quitó `functions/api/poll.js`.

## v3.3 — 15 de octubre de 2026 · Panel lateral, Cat Runner, Ruta y mejor navegación
- **Panel lateral con 4 pestañas** (`js/panel.js`, `css/panel.css`): *Ajustes* (decoración de temporada, mascota, reducir animaciones, tamaño del texto, paleta, versión clásica/moderna), *Explorar* (buscador de todo el sitio, secciones, atajos de teclado), *Tú* (logros, tus cifras, instalar la app, compartir) y *Más* (juego, estado actual). El botón de tema claro/oscuro sigue arriba. Los interruptores salieron del pie de página.
- **Cat Runner** (`js/game.js`, `css/game.css`): el «dino» sin conexión con el gato. Salta con Espacio/↑/toque, agáchate con ↓ o el botón. Moderna: dibujo suave con la paleta activa; clásica: pixel art real. Récord guardado y logros. Tecla **G**, desde el panel y también en la página **404**.
- **Sección «Ruta»** (`js/ruta.js`, `css/ruta.css`): ahora/después/hecho con barras, versiones y la encuesta «Tú decides» (`functions/api/poll.js`, tabla `poll_votes` en `schema.sql`; un voto por persona). Datos en `S.ruta`.
- **Navegación** (`js/nav.js`): la URL y el título de la pestaña siguen a la sección actual; el botón «atrás» cierra el panel; deslizar desde el borde izquierdo lo abre; botón «copiar enlace» en los títulos y en cada proyecto (`?p=id`); los saltos se reajustan si la página cambia de altura; avisos de conexión.
- **Compartir:** imagen `og.png` y `functions/_middleware.js` para que la URL sea absoluta.
- Caché de la PWA `cp-v6`. Para el encuesta y el middleware hace falta Pages conectado a Git (la subida directa no ejecuta Functions).

## v3.2 — 15 de octubre de 2026 · Dock, paletas y color por sección
- **Ajustes (misma versión):** el menú de arriba se queda siempre visible (logo y botón de tema) y, mientras el dock está puesto, muestra el nombre de la sección actual. El dock es una píldora centrada solo con atajos. La mascota pequeña camina por encima del dock y ya no se tapa. El gato grande dormido ahora cierra los ojos con una curva suave (también en pixel art) en vez de aplastarlos.
- **Dock de secciones** (`public/js/dock.js`, `public/css/dock.css`), en las dos versiones: al bajar del inicio aparece fijo en la ventana, resalta la sección actual (scroll-spy) y salta a la sección al tocar. En escritorio es una píldora flotante y el menú de arriba se queda igual (logo, enlaces y tema). En móvil el menú de arriba y el dock se **fusionan** en una barra inferior (logo · secciones · tema); se aparta cuando se abre el teclado. En la clásica es una barra de tareas pixel art.
- **Paletas Material de la versión moderna** (`public/css/palettes.css`): Naranja, Violeta, Menta, Rosa y Cielo, cada una en claro y oscuro con sus tonos de superficie. Se eligen en la tarjeta «Hoy» (se guarda en `cp-mpal`). «Automática» deja la paleta de la temporada. El gato mantiene sus colores.
- **Color por sección:** cada sección usa un tono de la paleta (primario, terciario o secundario): chip, subrayado, mancha de fondo, tarjetas y botones. Los proyectos alternan tonos. «Explora» y el dock usan el mismo reparto.
- La clásica no cambia de paleta de colores propia (sigue con la suya).
- Caché de la PWA `cp-v4`.

## v3.1 — 14 de octubre de 2026 · Un inicio nuevo y un gato más vivo
- **Sin secciones duplicadas:** la portada ya no repite las novedades ni los proyectos. Ahora tiene una tarjeta/panel «Hoy» (hora, cumpleaños, cifras con enlace) y una fila «Explora» con atajos a cada sección. Se quitaron de la clásica el ticker, las habilidades y el proyecto destacado (ya están en sus secciones).
- **Clásica coherente en toda la página:** cada sección es una ventana pixel art con barra de título (`novedades.exe`, `proyectos.exe`…), igual que la ventana del inicio.
- **Gato nuevo, con el diseño de tu imagen de referencia:** contorno oscuro, orejas altas, mechones en las mejillas, ojos grandes y brillantes, collar rojo con cascabel dorado, patas largas, pecho claro y cola esponjosa. Mantiene los colores naranjas de siempre. La versión clásica es el mismo gato en pixel art (se genera a partir de las mismas formas).
- **Inicio rediseñado** (`public/css/hero.css`, `public/js/hero.js`), en las dos versiones y también en móvil:
  - **Moderna:** texto a la izquierda, gato en el centro y una tarjeta de novedades a la derecha (se desliza sola, con flechas y con el dedo en el móvil), más una fila de proyectos de colores debajo. En pantallas pequeñas todo se apila y la fila de proyectos se desliza de lado.
  - **Clásica:** una ventana pixel art («copys-place.exe») con tres columnas: presentación, paleta de colores y un «reproductor» de habilidades a la izquierda; el gato en su pantalla en medio (con botón para verlo en grande); y reloj con cuenta atrás al cumpleaños, proyecto destacado y estadísticas a la derecha. Debajo, un ticker de novedades y la fila de proyectos.
  - Paleta de la versión clásica: naranja, violeta, menta, rosa y cielo (se recuerda la elegida).
- **Gato nuevo:** ahora está sentado y es el mismo en las dos versiones: estilizado en la moderna (conserva los gorros de todas las temporadas) y en pixel art en la clásica. Sustituye al gato dentro de la caja.
- **Más reacciones del gato** (`js/cat.js`): los ojos siguen al cursor y las pupilas se dilatan si te acercas, la cabeza se inclina hacia ti, mueve las orejas solo, mueve la cola más rápido al pasar el cursor, se ríe y suelta corazoncitos al tocarlo, ronronea y vibra si lo mantienes pulsado, bosteza si te quedas quieto y se duerme después (se despierta al moverte), se sorprende al cambiar de tema claro/oscuro y se pone melancólico el 30 de agosto. Se maneja con teclado (Enter o Espacio). Cada toque suma al contador de caricias.
- **Rendimiento:** las animaciones de pseudoelementos también se pausan cuando no se ven, y la versión clásica anima menos huellas decorativas y sin capas extra.
- **Arreglo en móvil:** los puntos del carrusel de novedades ya no hacen que la página se desplace de lado.

## v3.0 — 13 de octubre de 2026 · Cloudflare Pages
- El sitio pasa a **Cloudflare Pages**: el sitio vive en `public/`, con `wrangler.toml` y revisión automática en GitHub (`.github/workflows/ci.yml`).
- **Buzón real** (`functions/api/guestbook.js` + base de datos D1): los mensajes llegan al servidor, se revisan en `/admin` y solo los aprobados se publican. Con anti-spam (campo trampa, límite por persona y Cloudflare Turnstile opcional). Si el servidor no está disponible, el buzón sigue funcionando en modo local.
- **Caricias de todo el mundo** (`functions/api/pet.js`): la mascota cuenta cuántas caricias lleva entre todos los visitantes.
- **Seguridad y velocidad** (`public/_headers`): política de seguridad de contenido, cabeceras modernas y caché afinada (fuentes un año, código siempre revalidado).
- **Enlaces cortos** (`public/_redirects`): atajos tipo `/github`; y una página `/links` con todas las redes.
- **App instalable** (`manifest.webmanifest`, `sw.js`, iconos): se puede instalar en el móvil o el escritorio y abre sin conexión.
- **Analítica opcional** de Cloudflare sin cookies (`analyticsToken` en `data/content.js`).
- **Redes actualizadas** y retirados algunos enlaces antiguos.
- **KAT Bot** pasa a Discord (el repositorio sigue siendo el mismo).
- **Rendimiento de la versión clásica:** las animaciones se pausan cuando no se ven, las secciones fuera de pantalla no se dibujan hasta acercarse, el gato dejó de consultar su posición cada 0,4 s y las decoraciones pesadas se simplifican.
- La versión clásica recuerda que la página nació en **Neocities** (nota en el pie de página, solo en la clásica).
- Easter egg: los 5 toques rápidos van en el gato grande del inicio (Konami y `?classic` siguen igual).
- Videojuego: el nombre clave es **«Copy's Treasure»**.
- Acerca de mí: especialidad en composición para instrumentos de cuerda (violín, viola, violonchelo y contrabajo).
- Nueva fecha conmemorativa: 30 de agosto (decoración tranquila; la mascota duerme).
- Novedades de octubre: nuevo hogar en Cloudflare Pages y servidor de Discord.

## v2.3 — 8 de octubre de 2026 · Más temporadas y mascota
- Temporadas nuevas (solo versión moderna, con paleta clara/oscura, accesorio para el gato, efectos y aviso propios):
  - San Valentín: todo febrero (corazones que suben, diadema de corazones).
  - Orgullo: todo junio (franja de arcoíris, título arcoíris, confeti de colores; el 28 de junio, aviso especial).
  - Año Nuevo: del 1 al 7 de enero (fuegos artificiales, destellos, sombrero de copa).
  - Día del Gato: 8 de agosto (peces, huellitas, corona).
- Orden de prioridad: cumpleaños, Día del Gato, Año Nuevo, San Valentín, Orgullo, Halloween, Navidad.
- Mascota interactiva (`js/pet.js`, `css/pet.css`): un gatito que pasea por el borde inferior, mira al cursor, se duerme si estás quieto, se deja acariciar (corazones, maullidos y contador de caricias), se puede coger y soltar (cae y rebota) y lleva el accesorio de la temporada. Se dibuja en vector en la versión moderna y en pixel art en la clásica. Interruptor "Mascota" en el pie de página.
- Extras: cuenta regresiva al cumpleaños en el pie de página (`js/extras.js`) y un título de pestaña que te llama cuando te vas.
- Novedad de octubre sobre todo lo anterior.

## v2.2 — 7 de octubre de 2026 · Temporadas
- Nuevo: temporadas solo en la versión moderna, automáticas según la fecha del visitante.
  - Halloween: todo octubre (murciélagos, arañas, telarañas, niebla, gorro de bruja).
  - Cumpleaños: 29 de octubre (globos, confeti, gorrito de fiesta, aviso con enlace al buzón).
  - Navidad: noviembre y diciembre (nieve, lucecitas, gorro de Santa).
- Cada temporada tiene paleta propia en modo claro y oscuro.
- Interruptor en el pie de página para apagar la decoración; `?season=` para probarlas.
- Nuevos archivos: `data/calendar.js`, `css/seasons.css`, `js/seasons.js`.
- Novedades: proyecto de videojuego personal («Copy's Treasure», nombre clave) con primera alpha próxima en la página y GitHub; nueva tarjeta en Proyectos.
- Documentación: README y este historial.

## v2.1 — 6 de octubre de 2026 · Secciones por datos y versión clásica
- Las secciones y el menú se generan desde `data/content.js`: añadir una sección no requiere tocar `index.html`.
- Nueva sección Libros, con lector de PDF integrado.
- Nueva sección Avances, en formato de línea de tiempo.
- Versión clásica (pixel art naranja/violeta de 2025) como easter egg: código Konami, 5 toques al gatito del logo (desde v2.4, al gato grande) o `?classic`. Compatible con modo claro/oscuro.
- Novedades de octubre 2026 en el sitio.

## v2.0 — 5 de octubre de 2026 · Rediseño moderno
- Rediseño completo inspirado en Material Design 3, conservando la estética de gatos.
- Slider de novedades, animaciones fluidas, modo claro/oscuro con transición circular, gato que sigue el cursor.
- Sin dependencias ni build; fuentes propias.

## Historial anterior
- Agosto 2026: rediseño modular con datos en JSON y modo noche.
- 2025: primera versión, pixel art naranja y violeta.
