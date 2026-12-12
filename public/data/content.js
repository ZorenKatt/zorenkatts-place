/* ==========================================================
   CONTENIDO BASE de la página (plantilla)

   Aquí solo vive lo mínimo para que el sitio arranque. El contenido real
   (novedades, proyectos, libros, galería, avances, redes, biografía...) se
   escribe en el panel /admin y se guarda en Cloudflare: lo del panel manda
   sobre este archivo. Los textos de ejemplo de abajo explican el formato.

   Reglas de este archivo (es JavaScript):
   - Los textos van entre comillas dobles y cada elemento de una lista lleva coma.
   - Los iconos son nombres de Material Symbols: code, pets, menu_book, mic ...
   ========================================================== */

window.SITE = {
  /* ---------- Identidad ---------- */
  name: "Zoren's Place",          // nombre de la página (menú, pestaña, pie)
  fullName: "Alexander Jerrard",  // nombre completo (ventana "Conóceme", página de enlaces)
  alias: "Zoren",                 // cómo te llama la mascota
  role: "Tu rol o profesión en una línea. Se cambia en el panel: Conóceme y redes",

  /* De dónde sale cada lista: "d1" = base de datos de Cloudflare (panel /admin),
     "repo" = este archivo, "mezcla" = los dos juntos. */
  fuentes: { novedades: "d1", avances: "d1", galeria: "d1", libros: "d1", ruta: "d1", estado: "d1", proyectos: "d1", redes: "d1", versiones: "d1" },

  /* Correo opcional para mensajes importantes (vacío = no se muestra). */
  contact: { email: "", subject: "Mensaje desde mi página" },

  /* Línea de estado y frase del inicio. En el panel: Inicio. */
  status: { text: "Aquí va lo que estás haciendo ahora", icon: "code" },
  tagline: "Una frase corta bajo el título. Cámbiala en el panel: Inicio.",

  /* ---------- Secciones ----------
     El menú y la página se arman con esta lista, en este orden.
     Para añadir una sección nueva basta con otro bloque:
       { id: "mi-seccion", type: "cards", nav: "Mi sección", icon: "star",
         overline: "Etiqueta", title: "Título", lead: "Subtítulo opcional", band: true,
         items: [ { title: "...", description: "...", icon: "pets", url: "..." } ] }
     Tipos: updates · feed · projects · books · gallery · about · mailbox · cards
     (cada uno lee su lista: updates, feed, projects, books, gallery, bio/skills/social, guestbook;
      con  source: "otraLista"  se cambia de dónde lee). */
  sections: [
    { id: "novedades", type: "updates", nav: "Novedades", icon: "campaign",
      overline: "Novedades", title: "Lo más reciente" },

    { id: "proyectos", type: "projects", nav: "Proyectos", icon: "apps", band: true,
      overline: "Proyectos", title: "Lo que estoy creando",
      lead: "Toca una tarjeta para ver los detalles." },

    { id: "libros", type: "books", nav: "Libros", icon: "auto_stories",
      overline: "Libros", title: "Para leer sin prisa",
      lead: "Mis historias en PDF: léelas aquí mismo o descárgalas." },

    { id: "galeria", type: "gallery", nav: "Galería", icon: "photo_library",
      overline: "Galería", title: "Dibujitos y cosas bonitas" },

    { id: "avances", type: "feed", nav: "Avances", icon: "edit_note",
      overline: "Avances", title: "Cositas en proceso",
      lead: "Notas rápidas, bocetos y fragmentos de lo que voy haciendo." },

    { id: "buzon", type: "mailbox", nav: "Buzón", icon: "forum", band: true,
      overline: "Buzón", title: "Déjame un mensaje",
      lead: "Un saludo, una idea o una pregunta: todo es bienvenido." }
  ],

  /* ---------- Conóceme ----------
     Estos textos solo sirven de guía. Al escribir en el panel (Conóceme y redes) se reemplazan.
     En el panel los párrafos se separan con una línea en blanco y las habilidades van una por línea. */
  bio: [
    "Escribe aquí tu presentación: quién eres y qué haces. Cada texto entre comillas es un párrafo.",
    "Si lo haces desde el panel, separa los párrafos con una línea en blanco.",
    "Lo que escribas en el panel reemplaza estos textos."
  ],
  skills: [
    "Una habilidad por línea",
    "Ejemplo: Diseño web",
    "Ejemplo: Escritura creativa"
  ],

  /* ---------- Redes ----------
     Se editan en el panel (Conóceme y redes). Cada una: { name, url, icon, note (opcional) }. */
  social: [
    { name: "GitHub", url: "https://github.com/ZorenKatt", icon: "code" }
  ],

  /* ---------- Listas de contenido ----------
     Todas se llenan desde el panel. Si prefieres escribirlas aquí, el formato es:

     updates (novedades): la clave es el mes y lo más nuevo va arriba.
       "diciembre-2026": [ { date: "2026-12-05", title: "Título", description: "Texto", category: "Sitio", icon: "campaign" } ]
     feed (avances): { date: "2026-10-05", title: "Título", text: "El avance", tag: "Código",
                       project: "id-de-un-proyecto", image: "assets/avances/boceto.png", imageAlt: "...",
                       link: { label: "Leer más", url: "..." } }
     projects: { id: "mi-proyecto", title: "Nombre", icon: "pets", category: "Código", description: "Corta",
                 longDescription: "Larga", tags: ["Web"], status: "En desarrollo", lastUpdated: "Diciembre 2026",
                 progress: 40, links: [ { label: "Ver", url: "https://...", icon: "code" } ] }
     books: { id: "mi-libro", title: "Título", subtitle: "Novela", description: "De qué trata", status: "Publicado",
              year: 2026, tags: ["Ficción"], cover: "/media/...", file: "/media/...pdf", pages: 120 }
     gallery: { src: "/media/...", alt: "Describe la imagen", caption: "Leyenda opcional" }
     ruta: { now: [{ t: "Texto", p: 40 }], next: [{ t: "Texto", p: 0 }], done: ["Texto"],
             versions: [{ v: "V1", name: "Nombre", when: "2026", now: true, items: [["V1", "Qué trajo"]] }] } */
  updates: {},
  feed: [],
  projects: [],
  books: [],
  gallery: [],
  ruta: { now: [], next: [], done: [], versions: [] },

  /* ---------- Buzón ----------
     api: buzón real de Cloudflare (funciones + D1). "" lo desactiva.
     turnstileSiteKey: clave pública de Turnstile contra el spam (opcional).
     endpoint: alternativa sin Cloudflare, un servicio de formularios (opcional). */
  guestbook: {
    api: "/api/guestbook",
    turnstileSiteKey: "",
    endpoint: "",
    maxLength: 280
  },

  /* Token de Cloudflare Web Analytics (opcional, sin cookies). Vacío = desactivada. */
  analyticsToken: "",

  /* Estilo retro secreto: true = el interruptor aparece solo tras descubrirlo
     (código Konami, 5 toques a la mascota o ?retro en la dirección). false = siempre visible. */
  classic: {
    secret: true
  }
};
