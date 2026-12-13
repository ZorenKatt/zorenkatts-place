/* ==========================================================
   Panel /admin de Zoren's Place
   Un solo archivo: acceso, navegación en el orden de la página, listas,
   editores con ayuda y vista previa, subida de archivos, importación
   desde content.js, ajustes y buzón.
   Habla con /api/admin/data, /api/admin/media y /api/admin/guestbook.
   ========================================================== */
(function () {
  "use strict";
  var root = document.documentElement;
  var tok = "", meta = null, SITE = null, view = "resumen", addFn = null;
  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* ---------- Utilidades ---------- */
  function h(tag, attrs) {
    var el = document.createElement(tag), i, k, c;
    if (attrs) for (k in attrs) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else if (k === "html") el.innerHTML = v;
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (i = 2; i < arguments.length; i++) {
      c = arguments[i];
      if (c == null || c === false) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x) el.appendChild(typeof x === "string" ? document.createTextNode(x) : x); });
      else el.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    }
    return el;
  }
  function ic(name, cls) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("class", "ico " + (cls || "")); s.setAttribute("aria-hidden", "true");
    var u = document.createElementNS("http://www.w3.org/2000/svg", "use");
    u.setAttribute("href", "#i-" + name); s.appendChild(u); return s;
  }
  function btn(label, o) {
    o = o || {};
    var b = h("button", { type: "button", class: "btn " + (o.cls || ""), "aria-label": o.aria || (o.icon && !label ? o.title : null), title: o.title, onclick: o.on });
    if (o.icon) b.appendChild(ic(o.icon, o.sm ? "sm" : ""));
    if (label) b.appendChild(document.createTextNode(label));
    return b;
  }
  function today() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function fmtSize(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; }
  function fmtDate(s) { if (!/^\d{4}-\d{2}-\d{2}/.test(s || "")) return s || ""; var p = s.slice(0, 10).split("-"); return +p[2] + "/" + +p[1] + "/" + p[0]; }
  function slug(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
  function toast(msg, type, act) {
    var t = h("div", { class: "toast " + (type || "ok") }, ic(type === "err" ? "close" : "check"), h("span", { text: msg }),
      act ? h("button", { class: "toast-act", type: "button", text: act.label, onclick: function () { t.remove(); act.fn(); } }) : null);
    $("#toasts").appendChild(t);
    setTimeout(function () { t.classList.add("out"); setTimeout(function () { t.remove(); }, 300); }, act ? 8000 : type === "err" ? 5200 : 2600);
  }
  function api(url, o) {
    o = o || {};
    var hd = { Authorization: "Bearer " + tok };
    if (o.json) { hd["Content-Type"] = "application/json"; o.body = JSON.stringify(o.json); }
    o.headers = Object.assign(hd, o.headers || {});
    return fetch(url, o).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: "bad-response" }; }).then(function (d) {
        d._status = r.status;
        if (r.status === 401) { logout("La contraseña no es válida o expiró."); }
        return d;
      });
    }).catch(function () { return { ok: false, error: "network", _status: 0 }; });
  }
  function errText(d) {
    var m = { "admin-disabled": "El panel está desactivado: falta el secreto ADMIN_TOKEN en Cloudflare.", "no-db": "No hay base de datos D1 enlazada (binding DB).", network: "No se pudo conectar. Revisa tu internet.", "too-big": "El archivo es demasiado grande para este almacenamiento.", "pdf-needs-r2": "Los PDF necesitan un bucket R2 (MEDIA). Mientras tanto pega un enlace.", "too-many": "Demasiados intentos fallidos. Espera unos 15 minutos y vuelve a probar.", "need-confirm": "Falta confirmar la restauración.", "bad-backup": "Ese archivo no es un respaldo válido de este sitio.", "bad-type": "Tipo de archivo no permitido (usa PNG, JPG, WebP, GIF, AVIF o PDF)." };
    return m[d && d.error] || ("No se pudo completar (" + ((d && d.error) || "error") + ")");
  }

  /* ---------- Diálogos ---------- */
  function dialog(title, body, foot, cls) {
    var d = h("dialog", { class: cls || "", "aria-label": title });
    var x = btn("", { cls: "ghost icon", icon: "close", title: "Cerrar", on: function () { d.dispatchEvent(new Event("cancel", { cancelable: true })) || 0; if (!d._guard || d._guard()) d.close(); } });
    d.appendChild(h("div", { class: "dlg-h" }, h("h2", { text: title }), x));
    d.appendChild(h("div", { class: "dlg-b" }, body));
    if (foot) d.appendChild(h("div", { class: "dlg-f" }, foot));
    d.addEventListener("close", function () { setTimeout(function () { d.remove(); }, 50); });
    d.addEventListener("cancel", function (e) { if (d._guard && !d._guard()) e.preventDefault(); });
    document.body.appendChild(d); d.showModal(); return d;
  }
  function confirmDlg(title, text, okLabel, danger) {
    return new Promise(function (res) {
      var ok = btn(okLabel || "Aceptar", { cls: danger ? "danger" : "filled" }), no = btn("Cancelar", { cls: "ghost" }), done = false;
      var d = dialog(title, h("p", { text: text }), [no, ok], "sm");
      function end(v) { if (done) return; done = true; res(v); d.close(); }
      ok.onclick = function () { end(true); }; no.onclick = function () { end(false); };
      d.addEventListener("close", function () { end(false); });
      (danger ? no : ok).focus();
    });
  }

  /* ---------- Acceso ---------- */
  function logout(msg) {
    tok = ""; try { sessionStorage.removeItem("cp-admin"); localStorage.removeItem("cp-admin"); } catch (e) {}
    showLogin(msg);
  }
  function showLogin(msg) {
    $("#boot").hidden = true; $("#app").hidden = true;
    var L = $("#login"); L.hidden = false; L.innerHTML = "";
    var inp = h("input", { type: "password", id: "tok", autocomplete: "current-password", required: true, placeholder: "ADMIN_TOKEN" });
    var keep = h("input", { type: "checkbox", id: "keep" });
    var st = h("p", { class: "small", role: "alert", style: "color:var(--error);min-height:1.2em", text: msg || "" });
    var go = h("button", { class: "btn filled", type: "submit" }, "Entrar");
    var form = h("form", { class: "card", onsubmit: function (e) {
      e.preventDefault(); tok = inp.value.trim(); if (!tok) return;
      go.classList.add("is-busy"); st.textContent = "";
      try { (keep.checked ? localStorage : sessionStorage).setItem("cp-admin", tok); localStorage.setItem("cp-yo", "1"); } catch (x) {}
      boot().then(function (okk) { go.classList.remove("is-busy"); if (!okk && !st.textContent) st.textContent = "No se pudo entrar."; });
    } },
      h("div", { class: "logo" }, ic("pet", "lg")),
      h("h1", {}, "Panel de ", h("span", { class: "w1", text: "Zoren's" }), " ", h("span", { class: "w2", text: "Place" })),
      h("p", { class: "muted", text: "Escribe la contraseña del panel para editar el contenido del sitio." }),
      h("div", { class: "field" }, h("label", { for: "tok", text: "Contraseña" }), inp),
      h("label", { class: "check" }, keep, "Mantener la sesión en este dispositivo"),
      st, go);
    L.appendChild(form); inp.focus();
  }

  /* ---------- Datos del sitio (content.js) para importar ---------- */
  function loadSite() {
    if (SITE) return Promise.resolve(SITE);
    return new Promise(function (res) {
      var s = document.createElement("script"); s.src = "/data/content.js";
      s.onload = function () { SITE = window.SITE || {}; res(SITE); };
      s.onerror = function () { SITE = {}; res(SITE); };
      document.head.appendChild(s);
    });
  }

  /* ---------- Definición de contenidos ---------- */
  var ICONS = "campaign apps photo_library person forum smart_toy menu_book mic code pets favorite palette inventory_2 rocket_launch link smart_display music_note chat home image mail edit_note auto_stories sports_esports history_edu ac_unit cake celebration redeem park star stars nightlight videogame_asset emoji_events bolt flag schedule update check_circle tune headset_mic photo_camera alternate_email groups share public language movie_creation brush piano".split(" ");
  var CATS = ["Sitio", "Proyectos", "Libros", "Comunidad", "Otros"];
  var ENT = {
    novedades: { label: "Novedades", one: "novedad", icon: "campaign", fields: [
      { k: "titulo", l: "Título", t: "text", req: 1, max: 140, hint: "Lo primero que se ve en la tarjeta de novedades." },
      { k: "fecha", l: "Fecha", t: "date", req: 1, def: today, hint: "Hoy por defecto. Lo más nuevo se muestra primero." },
      { k: "categoria", l: "Categoría", t: "text", list: CATS, def: "Sitio" },
      { k: "icono", l: "Icono", t: "select", opts: ICONS, def: "campaign" },
      { k: "descripcion", l: "Descripción", t: "area", full: 1, max: 1200, hint: "Una o dos frases. Se muestra debajo del título." },
      { k: "publicar_en", l: "Publicar el (opcional)", t: "date", hint: "Si eliges un día, queda oculto hasta entonces y se publica solo." },
      { k: "publicado", l: "Publicado", t: "bool", def: 1, hint: "Apagado = borrador: queda guardado pero no se ve en el sitio." }],
      help: "Las novedades salen en el carrusel de Inicio y en la página /novedades, de la más nueva a la más vieja. No necesitas ordenarlas: manda la fecha.",
      preview: function (d) { return pv("campaign", d.titulo || "Título de la novedad", d.descripcion || "Aquí se verá la descripción.", [fmtDate(d.fecha), d.categoria]); },
      title: function (r) { return r.titulo; }, sub: function (r) { return r.descripcion; }, meta: function (r) { return [fmtDate(r.fecha), r.categoria]; } },
    avances: { label: "Avances", m: 1, one: "avance", icon: "history", fields: [
      { k: "titulo", l: "Título", t: "text", max: 140 },
      { k: "fecha", l: "Fecha", t: "date", req: 1, def: today },
      { k: "proyecto", l: "Proyecto", t: "text", max: 60 },
      { k: "etiqueta", l: "Etiqueta", t: "text", max: 40 },
      { k: "texto", l: "Texto", t: "area", req: 1, full: 1, max: 2000 },
      { k: "imagen", l: "Imagen", t: "image", full: 1 },
      { k: "imagen_alt", l: "Texto alternativo de la imagen", t: "text", full: 1, max: 200 },
      { k: "enlace_texto", l: "Texto del enlace", t: "text", max: 60 },
      { k: "enlace_url", l: "URL del enlace", t: "text", max: 400 },
      { k: "publicar_en", l: "Publicar el (opcional)", t: "date", hint: "Si eliges un día, queda oculto hasta entonces y se publica solo." },
      { k: "publicado", l: "Publicado", t: "bool", def: 1 }],
      title: function (r) { return r.titulo || (r.texto || "").slice(0, 60); }, sub: function (r) { return r.texto; }, meta: function (r) { return [fmtDate(r.fecha), r.proyecto, r.etiqueta]; }, thumb: "imagen" },
    galeria: { label: "Galería", one: "imagen", icon: "photo_library", fields: [
      { k: "src", l: "Imagen", t: "image", req: 1, full: 1 },
      { k: "alt", l: "Texto alternativo (accesibilidad)", t: "text", full: 1, max: 200 },
      { k: "leyenda", l: "Leyenda visible", t: "text", full: 1, max: 200 },
      { k: "publicar_en", l: "Publicar el (opcional)", t: "date", hint: "Si eliges un día, queda oculto hasta entonces y se publica solo." },
      { k: "publicado", l: "Publicado", t: "bool", def: 1 }] },
    libros: { label: "Libros", m: 1, one: "libro", icon: "menu_book", fields: [
      { k: "titulo", l: "Título", t: "text", req: 1, max: 140 },
      { k: "subtitulo", l: "Subtítulo", t: "text", max: 100 },
      { k: "slug", l: "Identificador (URL)", t: "text", max: 60, hint: "Se genera del título si lo dejas vacío." },
      { k: "estado", l: "Estado", t: "text", list: ["En pausa", "En escritura", "Publicado", "Borrador", "Próximamente"], max: 40, hint: "Elige uno de la lista o escribe el tuyo." },
      { k: "anio", l: "Año", t: "num", min: 1900, max: 2200 },
      { k: "paginas", l: "Páginas", t: "num", min: 0, max: 99999 },
      { k: "etiquetas", l: "Etiquetas (separadas por coma)", t: "text", full: 1, max: 200, hint: "Ejemplo: Fantasía, Aventura, Capítulos." },
      { k: "descripcion", l: "Descripción", t: "area", full: 1, max: 1200 },
      { k: "portada", l: "Portada", t: "image", full: 1, cover: 1 },
      { k: "archivo", l: "Archivo PDF", t: "pdf", full: 1, hint: "Sube el PDF (necesita R2) o pega un enlace." },
      { k: "publicar_en", l: "Publicar el (opcional)", t: "date", hint: "Si eliges un día, queda oculto hasta entonces y se publica solo." },
      { k: "publicado", l: "Publicado", t: "bool", def: 1 }],
      help: "Cada libro tiene su portada, etiquetas y un PDF para leer o descargar. Usa las flechas para cambiar el orden en que aparecen.",
      preview: function (d) { return pv("menu_book", d.titulo || "Título del libro", d.subtitulo || d.descripcion || "", [d.estado, d.anio]); },
      title: function (r) { return r.titulo; }, sub: function (r) { return r.descripcion; }, meta: function (r) { return [r.subtitulo, r.estado, r.anio]; }, thumb: "portada", order: 1 },
    proyectos: { label: "Proyectos", m: 1, one: "proyecto", icon: "apps", fields: [
      { k: "titulo", l: "Nombre del proyecto", t: "text", req: 1, max: 100 },
      { k: "categoria", l: "Categoría", t: "text", list: ["Código", "Escritura", "Música", "Arte", "Comunidad", "Otros"], max: 40 },
      { k: "icono", l: "Icono", t: "select", opts: ICONS, def: "pets", hint: "Es el dibujito de la tarjeta. El color lo pone la página según el lugar del proyecto." },
      { k: "estado", l: "Estado", t: "text", list: ["Proyecto principal", "En desarrollo", "En pausa", "Terminado", "Archivado"], max: 40 },
      { k: "actualizado", l: "Última actualización", t: "text", max: 40, hint: "Texto libre. Ejemplo: Diciembre 2026." },
      { k: "progreso", l: "Progreso (0 a 100)", t: "num", min: 0, max: 100, hint: "Déjalo vacío si no quieres barra de progreso." },
      { k: "descripcion", l: "Descripción corta", t: "area", full: 1, max: 300, hint: "Se ve en la tarjeta. Una o dos frases." },
      { k: "descripcion_larga", l: "Descripción larga", t: "area", full: 1, max: 2000, hint: "Se ve al tocar la tarjeta." },
      { k: "etiquetas", l: "Etiquetas (separadas por coma)", t: "text", full: 1, max: 200, hint: "Ejemplo: Web, Cloudflare, Juego." },
      { k: "enlaces", l: "Enlaces", t: "area", full: 1, max: 800, hint: "Uno por línea, con este formato:  Texto | https://enlace | icono   (el icono es opcional, por ejemplo code)." },
      { k: "publicar_en", l: "Publicar el (opcional)", t: "date", hint: "Si eliges un día, queda oculto hasta entonces y se publica solo." },
      { k: "publicado", l: "Publicado", t: "bool", def: 1, hint: "Apagado = borrador: no se ve en el sitio." }],
      help: "Aquí van tus proyectos, en el mismo orden de la página. El color de cada tarjeta lo decide su posición (violeta, amarillo, naranja y vuelta a empezar), así que mover un proyecto con las flechas también cambia su color.",
      tone: 1, order: 1,
      preview: function (d, pos) { return pv(d.icono || "pets", d.titulo || "Nombre del proyecto", d.descripcion || "Aquí se verá la descripción corta.", [d.categoria, d.estado, d.progreso !== "" && d.progreso != null ? d.progreso + "%" : null].concat(String(d.etiquetas || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 4)), pos); },
      title: function (r) { return r.titulo; }, sub: function (r) { return r.descripcion; }, meta: function (r) { return [r.categoria, r.estado, r.actualizado]; } },
    redes: { label: "Redes", one: "red", icon: "share", fields: [
      { k: "nombre", l: "Nombre", t: "text", req: 1, max: 40, hint: "Ejemplo: GitHub, YouTube, Discord." },
      { k: "url", l: "Enlace", t: "text", req: 1, full: 1, max: 400, hint: "Debe empezar con https:// (o mailto: para un correo)." },
      { k: "icono", l: "Icono", t: "select", opts: ICONS, def: "link" },
      { k: "nota", l: "Nota (opcional)", t: "text", max: 200, hint: "Texto extra bajo el nombre. Ejemplo: tu usuario." },
      { k: "publicado", l: "Publicado", t: "bool", def: 1 }],
      help: "Los enlaces a tus redes salen en Conóceme y en la página de enlaces. Usa las flechas para ordenarlos. Cada red tiene además un enlace corto /go/nombre (por ejemplo /go/github) que redirige a su URL.",
      order: 1,
      preview: function (d) { return pv(d.icono || "link", d.nombre || "Nombre de la red", d.nota || d.url || "", []); },
      title: function (r) { return r.nombre; }, sub: function (r) { return r.nota || r.url; }, meta: function (r) { return [r.url.replace(/^https?:\/\/(www\.)?/, "").slice(0, 38), "/go/" + slug(r.nombre)]; } },
    fechas: { label: "Fechas", one: "fecha", icon: "cake", fields: [
      { k: "nombre", l: "Nombre", t: "text", req: 1, full: 1, max: 80, hint: "Ejemplo: Cumpleaños de Zoren." },
      { k: "mes", l: "Mes", t: "select", opts: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"], names: { 1: "Enero", 2: "Febrero", 3: "Marzo", 4: "Abril", 5: "Mayo", 6: "Junio", 7: "Julio", 8: "Agosto", 9: "Septiembre", 10: "Octubre", 11: "Noviembre", 12: "Diciembre" }, def: "1" },
      { k: "dia", l: "Día", t: "num", req: 1, min: 1, max: 31, def: 1 },
      { k: "anio", l: "Solo en este año (opcional)", t: "num", min: 0, max: 2200, hint: "Déjalo vacío o en 0 para que se repita cada año." },
      { k: "tipo", l: "Tipo", t: "select", opts: ["personal", "fecha", "festivo"], names: { personal: "Personal", fecha: "Conmemorativa", festivo: "Festivo" }, def: "personal" },
      { k: "icono", l: "Icono", t: "select", opts: ICONS, def: "celebration" },
      { k: "publicado", l: "Publicado", t: "bool", def: 1 }],
      help: "Fechas propias que salen en la tarjeta Hoy del inicio, junto a los festivos. Se ordenan solas por mes y día. Aquí van cumpleaños, aniversarios y cualquier día que quieras recordar.",
      preview: function (d) { return pv(d.icono || "celebration", d.nombre || "Nombre de la fecha", (d.dia || "?") + " de " + (["", "enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"][+d.mes] || "?") + (+d.anio ? " de " + d.anio : ", cada año"), [d.tipo]); },
      title: function (r) { return r.nombre; }, sub: function (r) { return r.dia + "/" + r.mes + (r.anio ? "/" + r.anio : " · cada año"); }, meta: function (r) { return [r.tipo]; } },
    versiones: { label: "Versiones", one: "versión", icon: "label", fields: [
      { k: "version", l: "Versión", t: "text", req: 1, max: 12, hint: "Ejemplo: V4." },
      { k: "nombre", l: "Nombre", t: "text", req: 1, max: 100, hint: "Ejemplo: Rediseño total." },
      { k: "cuando", l: "Cuándo", t: "text", max: 40, hint: "Ejemplo: 2026." },
      { k: "actual", l: "Es la versión actual", t: "bool", def: 0, hint: "Solo una debería estar marcada." },
      { k: "detalle", l: "Qué trajo", t: "area", full: 1, max: 1200, hint: "Una línea por punto, con este formato:  V4 | Qué cambió." },
      { k: "publicado", l: "Publicado", t: "bool", def: 1 }],
      help: "El historial que se abre desde la versión del sitio. La primera de la lista es la que se muestra arriba.",
      order: 1,
      preview: function (d) { return pv("label", (d.version || "V?") + " · " + (d.nombre || "Nombre"), String(d.detalle || "").split("\n").slice(0, 2).join(" · "), [d.cuando, +d.actual ? "Actual" : null]); },
      title: function (r) { return r.version + " · " + r.nombre; }, sub: function (r) { return (r.detalle || "").split("\n")[0]; }, meta: function (r) { return [r.cuando, +r.actual ? "Actual" : null]; } },
    ruta: { label: "Ruta", one: "elemento de la ruta", icon: "timeline", fields: [
      { k: "texto", l: "Texto", t: "text", req: 1, full: 1, max: 200 },
      { k: "tipo", l: "Columna", t: "select", opts: ["ahora", "siguiente", "hecho"], names: { ahora: "Ahora", siguiente: "Próximamente", hecho: "Hecho" }, def: "ahora" },
      { k: "progreso", l: "Progreso", t: "range", def: 0 },
      { k: "publicado", l: "Publicado", t: "bool", def: 1 }] }
  };
  var LISTS = ["novedades", "proyectos", "libros", "galeria", "avances", "ruta", "redes", "versiones"];
  var MODES = { repo: "Solo el archivo (repo)", mezcla: "Archivo + panel", d1: "Solo el panel" };
  var DEFMODE = { novedades: "mezcla", avances: "mezcla", galeria: "mezcla", libros: "mezcla", ruta: "repo", estado: "repo", proyectos: "d1", redes: "d1", versiones: "d1" };
  function modeOf(k) {
    var v = meta && meta.ajustes && meta.ajustes["fuente_" + k];
    if (!v && SITE && SITE.fuentes && SITE.fuentes[k]) v = SITE.fuentes[k];
    return MODES[v] ? v : DEFMODE[k];
  }

  /* ---------- Subida de archivos ---------- */
  function readB64(blob) { return new Promise(function (res, rej) { var f = new FileReader(); f.onload = function () { res(String(f.result).split(",")[1]); }; f.onerror = rej; f.readAsDataURL(blob); }); }
  function prepImage(file, limit, keep) {
    if (file.size <= limit && (keep || file.size <= limit)) return Promise.resolve(file);
    if (file.type === "image/gif") return Promise.reject(new Error("El GIF pesa demasiado; redúcelo antes de subirlo."));
    return createImageBitmap(file).then(function (bmp) {
      var scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), tries = [[scale, .84], [scale, .7], [scale * .8, .7], [scale * .6, .65], [scale * .45, .6]], i = 0;
      function next() {
        var t = tries[i++]; if (!t) return Promise.reject(new Error("No se pudo reducir la imagen lo suficiente."));
        var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(bmp.width * t[0])); c.height = Math.max(1, Math.round(bmp.height * t[0]));
        c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
        return new Promise(function (r) { c.toBlob(r, "image/webp", t[1]); }).then(function (b) { return b && b.size <= limit ? b : next(); });
      }
      return next();
    });
  }
  /* Recorte sencillo: proporción, zoom y posición; sube el resultado como una imagen nueva. */
  function recortar(src, listo) {
    var img = new Image(), cv = h("canvas", { class: "crop-cv", role: "img", "aria-label": "Vista previa del recorte" }), ctx = cv.getContext("2d");
    var ratio = h("select", { "aria-label": "Proporción" }, [["1", "Cuadrada 1:1"], ["1.3333", "Horizontal 4:3"], ["1.7778", "Panorámica 16:9"], ["0.75", "Vertical 3:4"]].map(function (o) { return h("option", { value: o[0], text: o[1] }); }));
    function rng(l, v, mn) { var i = h("input", { type: "range", min: mn || 0, max: mn ? 3 : 100, step: mn ? 0.05 : 1, value: v, oninput: draw }); return { i: i, el: h("label", { class: "crop-r" }, h("span", { text: l }), i) }; }
    var z = rng("Zoom", 1, 1), px = rng("Izquierda / derecha", 50), py = rng("Arriba / abajo", 50);
    ratio.addEventListener("change", draw);
    function area() {
      var r = Number(ratio.value), W = img.naturalWidth, H = img.naturalHeight, zoom = Number(z.i.value);
      var w = Math.min(W, H * r), hh = w / r; w /= zoom; hh /= zoom;
      return { x: (W - w) * px.i.value / 100, y: (H - hh) * py.i.value / 100, w: w, h: hh, r: r };
    }
    function draw() { if (!img.naturalWidth) return; var a = area(); cv.width = 480; cv.height = Math.round(480 / a.r); ctx.drawImage(img, a.x, a.y, a.w, a.h, 0, 0, cv.width, cv.height); }
    var ok = btn("Usar recorte", { cls: "filled" }), no = btn("Cancelar", { cls: "ghost" });
    var d = dialog("Recortar imagen", h("div", { class: "crop" }, cv, ratio, z.el, px.el, py.el), [no, ok]);
    no.onclick = function () { d.close(); };
    img.onload = draw;
    img.onerror = function () { toast("No se puede recortar esta imagen (debe estar en tu sitio).", "err"); d.close(); };
    img.src = src;
    ok.onclick = function () {
      if (!img.naturalWidth) return; var a = area(), out = document.createElement("canvas"), k = Math.min(1, 1600 / a.w);
      out.width = Math.round(a.w * k); out.height = Math.round(a.h * k); out.getContext("2d").drawImage(img, a.x, a.y, a.w, a.h, 0, 0, out.width, out.height);
      ok.classList.add("is-busy");
      out.toBlob(function (bl) {
        upload(new File([bl], "recorte.jpg", { type: "image/jpeg" }), true).then(function (r) { d.close(); listo(r.url); toast("Recorte subido"); loadMeta(); })
          .catch(function (e) { ok.classList.remove("is-busy"); toast(e.message, "err"); });
      }, "image/jpeg", 0.9);
    };
  }
  function upload(file, keep) {
    var pdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    var r2 = meta && meta.almacen === "r2";
    if (pdf && !r2) return Promise.reject(new Error(errText({ error: "pdf-needs-r2" })));
    if (!pdf && !/^image\//.test(file.type)) return Promise.reject(new Error(errText({ error: "bad-type" })));
    var prep = pdf ? Promise.resolve(file) : prepImage(file, r2 ? 8 * 1048576 : 900 * 1024, keep);
    return prep.then(function (blob) {
      if (r2) return api("/api/admin/media?name=" + encodeURIComponent(file.name), { method: "POST", body: blob, headers: { "Content-Type": blob.type || file.type } });
      return readB64(blob).then(function (b64) { return api("/api/admin/media", { method: "POST", json: { name: file.name, data: b64 } }); });
    }).then(function (d) { if (!d.ok) throw new Error(errText(d)); return d; });
  }

  /* ---------- Vista previa ---------- */
  var TONES = ["p", "t", "s"];
  function pv(icon, title, text, chips, pos) {
    var tone = pos != null ? TONES[pos % 3] : null;
    return h("div", { class: "pv" + (tone ? " tone-" + tone : "") },
      h("span", { class: "pv-i" }, ic(icon)),
      h("div", { class: "pv-b" }, h("b", { text: title }), text ? h("p", { text: text }) : null,
        h("div", { class: "pv-c" }, (chips || []).filter(Boolean).map(function (x) { return h("span", { class: "pill", text: String(x) }); }))));
  }

  /* ---------- Campos de formulario ---------- */
  function fieldEl(f, val) {
    var id = "f-" + f.k + "-" + Math.random().toString(36).slice(2, 6), get, el, input;
    var wrap = h("div", { class: "field" + (f.full ? " full" : "") });
    var lab = h("label", { for: id }, f.l, f.req ? h("span", { class: "req", "aria-hidden": "true" }, " *") : null);
    if (f.t === "bool") {
      input = h("input", { type: "checkbox", id: id }); input.checked = val == null ? !!f.def : !!+val;
      wrap = h("div", { class: "field" + (f.full ? " full" : "") }, h("label", { class: "switch" }, input, h("span", { class: "track" }), h("span", { text: f.l })));
      return { el: wrap, get: function () { return input.checked ? 1 : 0; }, input: input };
    }
    if (f.t === "area") input = h("textarea", { id: id, maxlength: f.max });
    else if (f.t === "select") {
      input = h("select", { id: id }, f.opts.map(function (o) { return h("option", { value: o, text: (f.names && f.names[o]) || o }); }));
    } else if (f.t === "range") {
      input = h("input", { type: "range", id: id, min: 0, max: 100, step: 5 });
      var out = h("output", { for: id });
      input.addEventListener("input", function () { out.textContent = input.value + "%"; });
      var v0 = val == null ? f.def || 0 : val; input.value = v0; out.textContent = v0 + "%";
      wrap.append(lab, h("div", { class: "range" }, input, out));
      return { el: wrap, get: function () { return +input.value; }, input: input };
    } else if (f.t === "image" || f.t === "pdf") return mediaField(f, val, wrap, lab, id);
    else {
      input = h("input", { type: f.t === "date" ? "date" : f.t === "num" ? "number" : "text", id: id, maxlength: f.max, min: f.min, max: f.t === "num" ? f.max : null });
      if (f.list) { var dl = h("datalist", { id: id + "-l" }, f.list.map(function (o) { return h("option", { value: o }); })); input.setAttribute("list", id + "-l"); wrap.appendChild(dl); }
    }
    var init = val == null ? (typeof f.def === "function" ? f.def() : f.def) : val;
    if (init != null) input.value = init;
    wrap.append(lab, input);
    if (f.hint) wrap.appendChild(h("p", { class: "hint", text: f.hint }));
    return { el: wrap, get: function () { return input.value; }, input: input };
  }
  function mediaField(f, val, wrap, lab, id) {
    var url = h("input", { type: "text", id: id, placeholder: f.t === "pdf" ? "https://... o sube un PDF" : "assets/... o /media/..." }); url.value = val || "";
    var keep = h("input", { type: "checkbox" });
    var th = h("div", { class: "thumb" + (f.cover ? " cover-3x4" : " contain") });
    var file = h("input", { type: "file", class: "sr", accept: f.t === "pdf" ? "application/pdf" : "image/*", tabindex: "-1" });
    function paint() {
      th.innerHTML = "";
      if (f.t === "pdf") th.appendChild(h("div", { style: "display:grid;place-items:center;height:100%;color:var(--on-surface-variant)" }, ic("pdf", "lg")));
      else if (url.value) { var i = h("img", { alt: "", src: url.value.replace(/^(?!https?:|\/|data:|blob:)/, "/") }); th.appendChild(i); }
    }
    var up = btn("Subir", { icon: "upload", sm: 1, cls: "tonal", on: function () { file.click(); } });
    var clr = btn("Quitar", { icon: "close", sm: 1, cls: "ghost", on: function () { url.value = ""; paint(); } });
    var crop = f.t === "image" ? btn("Recortar", { icon: "edit", sm: 1, cls: "ghost", on: function () {
      if (!url.value) return toast("Primero sube o elige una imagen.", "err");
      recortar(url.value.replace(/^(?!https?:|\/|data:|blob:)/, "/"), function (u) { url.value = u; paint(); });
    } }) : null;
    file.addEventListener("change", function () {
      var fl = file.files[0]; if (!fl) return; up.classList.add("is-busy");
      upload(fl, keep.checked).then(function (d) { url.value = d.url; paint(); toast("Archivo subido"); loadMeta(); })
        .catch(function (e) { toast(e.message, "err"); }).then(function () { up.classList.remove("is-busy"); file.value = ""; });
    });
    url.addEventListener("change", paint); paint();
    wrap.append(lab, h("div", { class: "media-field" }, th, h("div", {}, h("div", { class: "acts" }, up, crop, clr, file), url,
      f.t === "image" ? h("label", { class: "check keep small" }, keep, "Conservar sin tocar (pixel art)") : null)));
    return { el: wrap, get: function () { return url.value.trim(); }, input: url };
  }

  /* ---------- Editor ---------- */
  function openEditor(name, row, after, pos) {
    var E = ENT[name], inputs = [], dirty = false, grid = h("div", { class: "grid2" });
    E.fields.forEach(function (f) { var o = fieldEl(f, row ? row[f.k] : null); o.f = f; inputs.push(o); grid.appendChild(o.el); });
    var pvBox = E.preview ? h("div", { class: "pv-wrap" }, h("div", { class: "pv-t", text: "Así se verá (aproximado)" }), h("div", { class: "pv-s" })) : null;
    function paintPv() {
      if (!pvBox) return;
      var data = {}; inputs.forEach(function (o) { data[o.f.k] = o.get(); });
      var slot = $(".pv-s", pvBox); slot.innerHTML = ""; slot.appendChild(E.preview(data, pos));
    }
    grid.addEventListener("input", function () { dirty = true; paintPv(); });
    grid.addEventListener("change", paintPv);
    var save = btn("Guardar", { cls: "filled" }), cancel = btn("Cancelar", { cls: "ghost" });
    var d = dialog((row && row.id != null ? "Editar " : "Nueva ") + E.one, h("form", { onsubmit: function (e) { e.preventDefault(); go(); } }, grid, pvBox), [cancel, save]);
    paintPv();
    d._guard = function () { return !dirty || window.confirm("Hay cambios sin guardar. ¿Descartarlos?"); };
    cancel.onclick = function () { if (d._guard()) d.close(); };
    save.onclick = go;
    function go() {
      var data = {}, bad = false;
      if (row && row.id != null) data.id = row.id;
      inputs.forEach(function (o) {
        var v = o.get(); data[o.f.k] = v; var w = o.el;
        var empty = v === "" || v == null; w.classList.toggle("invalid", !!(o.f.req && empty)); if (o.f.req && empty) bad = true;
      });
      if (bad) { toast("Faltan campos obligatorios", "err"); var first = $(".invalid input, .invalid textarea", d); if (first) first.focus(); return; }
      if (name === "libros" && !data.slug) data.slug = slug(data.titulo);
      save.classList.add("is-busy");
      api("/api/admin/data", { method: "POST", json: { t: name, op: "save", row: data } }).then(function (r) {
        save.classList.remove("is-busy");
        if (!r.ok) return toast(errText(r), "err");
        dirty = false; d.close(); toast("Guardado. En unos segundos se ve en el sitio."); if (after) after(); loadMeta();
      });
    }
    d.addEventListener("keydown", function (e) { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); go(); } });
    var first = $("input:not([type=checkbox]):not([type=range]), textarea", d); if (first) first.focus();
  }

  /* ---------- Marco de la app ---------- */
  /* Mismo orden que la página. El cuarto valor es un título de grupo. */
  var TABS = [["resumen", "Resumen", "dashboard"], ["estadisticas", "Estadísticas", "chart"], ["inicio", "Inicio", "home", "La página, de arriba abajo"], ["conoceme", "Conóceme y redes", "person"], ["novedades", "Novedades", "campaign"], ["proyectos", "Proyectos", "apps"], ["libros", "Libros", "menu_book"], ["galeria", "Galería", "photo_library"], ["avances", "Avances", "history"], ["buzon", "Buzón", "mail"],
    ["versiones", "Versiones", "label", "Otras cosas"], ["ruta", "Ruta", "timeline"], ["fechas", "Fechas", "cake"], ["papelera", "Papelera", "delete"], ["ajustes", "Contacto y avisos", "tune"], ["archivos", "Archivos", "folder"]];
  var VIEWS = {};
  function setTheme() { var t = root.dataset.theme === "dark" ? "light" : "dark"; root.dataset.theme = t; try { localStorage.setItem("cp-theme", t); } catch (e) {} }
  function buildApp() {
    var app = $("#app"); app.innerHTML = "";
    var tabs = h("div", { class: "tabs", role: "tablist", "aria-label": "Secciones" });
    TABS.forEach(function (t) {
      if (t[3]) tabs.appendChild(h("div", { class: "tab-group", text: t[3] }));
      tabs.appendChild(h("button", { class: "tab", type: "button", role: "tab", id: "tab-" + t[0], "data-v": t[0], "aria-selected": "false", onclick: function () { go(t[0]); } }, ic(t[2]), h("span", { text: t[1] }), h("span", { class: "badge", hidden: true, id: "bd-" + t[0] })));
    });
    var side = h("nav", { class: "side", "aria-label": "Panel" },
      h("div", { class: "brand" }, h("div", { class: "logo" }, ic("pet")), h("div", {}, h("span", { class: "w1", text: "Zoren's" }), " ", h("span", { class: "w2", text: "Place" }), h("small", { text: "Panel de control" }))),
      tabs, h("div", { class: "sp" }),
      h("div", { class: "foot" }, btn("Ver el sitio", { cls: "outline sm", icon: "open_in_new", on: function () { window.open("/", "_blank", "noopener"); } }), btn("Cambiar tema", { cls: "ghost sm", icon: "visibility", on: setTheme }), btn("Salir", { cls: "ghost sm", icon: "logout", on: function () { logout(); } })));
    var top = h("header", { class: "top" }, h("h1", { id: "ttl", tabindex: "-1" }), h("span", { class: "grow" }),
      btn("", { cls: "ghost icon only-m", icon: "visibility", title: "Cambiar tema", on: setTheme }),
      btn("", { cls: "ghost icon only-m", icon: "logout", title: "Salir", on: function () { logout(); } }),
      h("span", { id: "topacts", style: "display:contents" }));
    var main = h("main", { class: "main" }, top, h("div", { class: "view", id: "view" }));
    app.append(side, main);
  }
  function go(v) {
    view = v; addFn = null; $("#topacts").innerHTML = "";
    document.querySelectorAll(".tab").forEach(function (t) { t.setAttribute("aria-selected", String(t.dataset.v === v)); });
    var t = TABS.filter(function (x) { return x[0] === v; })[0]; $("#ttl").textContent = t ? t[1] : v;
    document.title = (t ? t[1] + " · " : "") + "Panel · Zoren's Place";
    var V = $("#view"); V.innerHTML = ""; V.scrollTop = 0; window.scrollTo(0, 0);
    V.appendChild(skeleton());
    try { location.hash = v; } catch (e) {}
    VIEWS[v](V);
  }
  function skeleton() { return h("div", { class: "rows" }, [1, 2, 3].map(function () { return h("div", { class: "sk" }); })); }
  function empty(icon, title, text, action) { return h("div", { class: "empty" }, ic(icon), h("b", { text: title }), h("p", { text: text }), action); }
  function setBadges() {
    if (!meta) return;
    var p = meta.buzon.pendientes, b = $("#bd-buzon"); if (b) { b.textContent = p; b.hidden = !p; }
  }
  function loadMeta() { return api("/api/admin/data?t=resumen").then(function (d) { if (d.ok) { meta = d; setBadges(); } return d; }); }

  /* ---------- Resumen ---------- */
  VIEWS.resumen = function (V) {
    Promise.all([loadMeta(), loadSite()]).then(function (r) {
      var d = r[0]; V.innerHTML = "";
      if (!d.ok) { V.appendChild(h("div", { class: "alert err" }, ic("close"), h("div", { text: errText(d) }))); return; }
      var stack = h("div", { class: "stack" });
      if (d.buzon.pendientes) stack.appendChild(h("div", { class: "alert" }, ic("mail"), h("div", {}, h("b", { text: d.buzon.pendientes + (d.buzon.pendientes === 1 ? " mensaje espera" : " mensajes esperan") + " tu aprobación. " }), h("a", { href: "#buzon", onclick: function (e) { e.preventDefault(); go("buzon"); }, text: "Ir al buzón" }))));
      var stats = h("div", { class: "stats" });
      LISTS.forEach(function (k) {
        var t = d.tablas[k], E = ENT[k];
        stats.appendChild(h("button", { class: "card stat", type: "button", onclick: function () { go(k); } }, h("span", { class: "l" }, ic(E.icon), E.label), h("span", { class: "n", text: t.total }), h("span", { class: "d", text: t.total ? t.publicados + " publicados" : "Aún vacío en el panel" })));
      });
      stats.appendChild(h("button", { class: "card stat", type: "button", onclick: function () { go("fechas"); } }, h("span", { class: "l" }, ic("cake"), "Fechas"), h("span", { class: "n", text: d.tablas.fechas.total }), h("span", { class: "d", text: d.tablas.fechas.total ? d.tablas.fechas.publicados + " publicadas" : "Aún vacío en el panel" })));
      stats.appendChild(h("button", { class: "card stat" + (d.buzon.pendientes ? " hot" : ""), type: "button", onclick: function () { go("buzon"); } }, h("span", { class: "l" }, ic("mail"), "Buzón"), h("span", { class: "n", text: d.buzon.publicados + d.buzon.pendientes }), h("span", { class: "d", text: d.buzon.pendientes + " pendientes" })));
      stats.appendChild(h("button", { class: "card stat", type: "button", onclick: function () { go("archivos"); } }, h("span", { class: "l" }, ic("folder"), "Archivos"), h("span", { class: "n", text: d.archivos.total }), h("span", { class: "d", text: fmtSize(d.archivos.bytes) + " en " + (d.almacen === "r2" ? "R2" : "D1") })));
      stack.appendChild(stats);

      stack.appendChild(h("div", { class: "sect-title" }, ic("tune"), "Atajos"));
      stack.appendChild(h("div", { class: "tools" },
        btn("Nueva novedad", { cls: "filled", icon: "add", on: function () { openEditor("novedades", null, function () { go("novedades"); }); } }),
        btn("Nuevo proyecto", { cls: "filled", icon: "add", on: function () { openEditor("proyectos", null, function () { go("proyectos"); }, d.tablas.proyectos.total); } }),
        btn("Subir imágenes", { cls: "tonal", icon: "upload", on: function () { go("galeria"); } }),
        btn("Nuevo libro", { cls: "tonal", icon: "add", on: function () { openEditor("libros", null, function () { go("libros"); }); } }),
        btn("Mis redes", { cls: "tonal", icon: "share", on: function () { go("conoceme"); } })));

      stack.appendChild(h("div", { class: "sect-title" }, ic("history"), "De dónde sale cada contenido"));
      var card = h("div", { class: "card flat" }, h("p", { class: "muted small", text: "Cada lista puede salir solo del archivo del repositorio, de este panel, o de los dos juntos. Importar copia lo que hay en el archivo al panel para que lo edites aquí (y cambia la lista a \"Solo el panel\")." }));
      LISTS.concat(["estado"]).forEach(function (k) {
        var sel = h("select", { "aria-label": "Fuente de " + k }, Object.keys(MODES).map(function (m) { return h("option", { value: m, text: MODES[m], selected: m === modeOf(k) }); }));
        if (k === "estado") sel = h("select", { "aria-label": "Fuente del estado" }, ["repo", "d1"].map(function (m) { return h("option", { value: m, text: m === "repo" ? "Archivo (repo)" : "Panel (Ajustes)", selected: m === modeOf(k) }); }));
        sel.addEventListener("change", function () { setSetting("fuente_" + k, sel.value); });
        var info = k === "estado" ? "Texto de estado del inicio" : (d.tablas[k].total + " en el panel");
        var acts = h("div", {});
        if (k !== "estado") acts.appendChild(btn("Importar", { cls: "outline sm", icon: "upload", on: function () { importList(k); } }));
        card.appendChild(h("div", { class: "src-row" }, h("div", {}, h("div", { class: "nm", text: k === "estado" ? "Estado" : ENT[k].label }), h("div", { class: "info", text: info })), sel, acts));
      });
      stack.appendChild(card);

      stack.appendChild(h("div", { class: "sect-title" }, ic("folder"), "Almacenamiento de archivos"));
      var st = h("div", { class: "card flat" });
      if (d.almacen === "r2") st.append(h("span", { class: "pill ok", text: "R2 conectado" }), h("p", { class: "muted small", style: "margin-top:8px", text: "Puedes subir imágenes grandes y PDF de hasta 40 MB." }));
      else st.append(h("span", { class: "pill warn", text: "Solo D1" }), h("p", { class: "muted small", style: "margin:8px 0 4px", text: "Sin R2 solo se guardan imágenes de hasta 900 KB (se reducen solas). Para subir PDF de libros:" }),
        h("ol", { class: "steps" }, h("li", {}, "Cloudflare > R2 > crea el bucket zorenkatt-media."), h("li", {}, "Comprueba que wrangler.toml tiene el binding ", h("code", { text: "MEDIA" }), " con ese nombre."), h("li", {}, "Sube los cambios a GitHub para que se vuelva a desplegar.")),
        h("p", { class: "muted small", style: "margin-top:8px", text: "Mientras tanto puedes pegar un enlace externo al PDF." }));
      stack.appendChild(st);

      stack.appendChild(h("div", { class: "sect-title" }, ic("download"), "Respaldo"));
      stack.appendChild(respaldoCard());
      V.appendChild(stack);
    });
  };
  function respaldoCard() {
    var file = h("input", { type: "file", accept: "application/json,.json", hidden: true });
    function bajar() {
      return api("/api/admin/data?t=export").then(function (d) {
        if (d.ok === false || !d.tablas) { toast(errText(d), "err"); return false; }
        delete d._status;
        var a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(d, null, 1)], { type: "application/json" })), download: "zoren-respaldo-" + new Date().toISOString().slice(0, 10) + ".json" });
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        toast("Respaldo descargado"); return true;
      });
    }
    file.addEventListener("change", function () {
      var f = file.files[0]; file.value = ""; if (!f) return;
      f.text().then(function (t) {
        var b; try { b = JSON.parse(t); } catch (e) { return toast("El archivo no se puede leer.", "err"); }
        if (!b || b.formato !== "zorens-place-respaldo" || !b.tablas) return toast(errText({ error: "bad-backup" }), "err");
        var n = Object.keys(b.tablas).map(function (k) { return k + ": " + (b.tablas[k] || []).length; }).join(", ");
        confirmDlg("Restaurar respaldo", "Creado el " + String(b.creado || "").slice(0, 10) + ". Contiene " + n + ". Esto reemplaza todo el contenido actual del panel. Antes se descargará una copia de lo actual.", "Restaurar", true).then(function (ok) {
          if (!ok) return;
          bajar().then(function (hecho) {
            if (!hecho) return;
            api("/api/admin/data", { method: "POST", json: { t: "respaldo", op: "restore", backup: b, confirmar: true } }).then(function (r) {
              if (!r.ok) return toast(errText(r), "err");
              toast("Restaurado"); loadMeta(); go("resumen");
            });
          });
        });
      });
    });
    var copias = h("div", { class: "copias" });
    function fmtTam(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; }
    function cargarCopias() {
      api("/api/admin/data?t=respaldos").then(function (d) {
        copias.innerHTML = "";
        if (!d.ok) return;
        if (!d.r2) { copias.appendChild(h("p", { class: "muted small", text: "Las copias automáticas semanales necesitan R2 conectado." })); return; }
        copias.appendChild(h("p", { class: "muted small", text: "Con R2 conectado, al abrir el panel se crea una copia sola si la última tiene más de 7 días (se guardan las 10 más recientes)." }));
        if (!d.items.length) copias.appendChild(h("p", { class: "muted small", text: "Aún no hay copias guardadas." }));
        d.items.forEach(function (it) {
          copias.appendChild(h("div", { class: "toprow" }, h("span", { text: new Date(it.fecha).toLocaleString("es", { dateStyle: "medium", timeStyle: "short" }) + " · " + fmtTam(it.tam) + (/\/auto-/.test(it.clave) ? " · automática" : "") }),
            h("span", { class: "row", style: "gap:4px" },
              btn("", { cls: "ghost icon sm", icon: "download", title: "Descargar", on: function () {
                fetch("/api/admin/data?t=respaldo_bajar&clave=" + encodeURIComponent(it.clave), { headers: { Authorization: "Bearer " + tok } }).then(function (r) { return r.blob(); }).then(function (bl) {
                  var a = h("a", { href: URL.createObjectURL(bl), download: it.clave.slice(10) }); document.body.appendChild(a); a.click(); a.remove();
                });
              } }),
              btn("", { cls: "ghost icon sm", icon: "history", title: "Restaurar esta copia", on: function () {
                confirmDlg("Restaurar copia", "Esto reemplaza todo el contenido actual por el de esta copia. Antes se guarda una copia de lo actual.", "Restaurar", true).then(function (ok) {
                  if (ok) api("/api/admin/data", { method: "POST", json: { t: "respaldos", op: "restaurar", clave: it.clave, confirmar: true } }).then(function (r) { if (r.ok) { toast("Restaurado"); loadMeta(); go("resumen"); } else toast(errText(r), "err"); });
                });
              } }),
              btn("", { cls: "ghost icon sm", icon: "delete", title: "Borrar copia", on: function () {
                api("/api/admin/data", { method: "POST", json: { t: "respaldos", op: "borrar", clave: it.clave } }).then(function () { cargarCopias(); });
              } }))));
        });
        copias.appendChild(btn("Crear copia ahora", { cls: "tonal", icon: "cloud", on: function () { api("/api/admin/data", { method: "POST", json: { t: "respaldos", op: "crear" } }).then(function (r) { if (r.ok) { toast("Copia guardada"); cargarCopias(); } else toast(errText(r), "err"); }); } }));
      });
    }
    cargarCopias();
    return h("div", { class: "card flat" },
      h("p", { class: "muted small", text: "Descarga todo lo que editas en el panel (listas, textos, ajustes, buzón y la lista de archivos) en un solo archivo. Las imágenes y PDF siguen en R2; el respaldo solo recuerda cuáles son." }),
      h("div", { class: "row", style: "gap:8px;flex-wrap:wrap;margin-top:8px" },
        btn("Descargar respaldo", { cls: "tonal", icon: "download", on: bajar }),
        btn("Restaurar desde archivo", { cls: "outline", icon: "upload", on: function () { file.click(); } }), file), copias);
  }
  function setSetting(key, val) {
    var o = {}; o[key] = val;
    return api("/api/admin/data", { method: "POST", json: { t: "ajustes", op: "settings", values: o } }).then(function (r) {
      if (r.ok) { meta.ajustes = meta.ajustes || {}; if (val) meta.ajustes[key] = val; else delete meta.ajustes[key]; toast("Guardado"); } else toast(errText(r), "err");
      return r;
    });
  }

  /* ---------- Importar desde content.js ---------- */
  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  function rowsFrom(k) {
    var S = SITE || [], out = [], i;
    if (k === "novedades") {
      var U = S.updates || {};
      Object.keys(U).forEach(function (key) {
        var p = key.split("-"), mi = MESES.indexOf(p[0]), y = parseInt(p[1], 10); if (mi < 0 || !y) return;
        U[key].forEach(function (x, j) { out.push({ fecha: y + "-" + String(mi + 1).padStart(2, "0") + "-" + String(Math.max(1, 28 - j)).padStart(2, "0"), titulo: x.title, descripcion: x.description || "", categoria: x.category || "Sitio", icono: x.icon || "campaign", publicado: 1 }); });
      });
    } else if (k === "avances") {
      (S.feed || []).forEach(function (x) { out.push({ fecha: x.date || today(), titulo: x.title || "", texto: x.text || x.description || x.body || "-", etiqueta: x.tag || "", proyecto: x.project || "", imagen: x.image || "", imagen_alt: x.imageAlt || "", enlace_texto: x.link && x.link.text || "", enlace_url: x.link && x.link.url || "", publicado: 1 }); });
    } else if (k === "galeria") {
      (S.gallery || []).forEach(function (x, j) { out.push({ src: x.src, alt: x.alt || "", leyenda: x.caption || "", orden: j * 10, publicado: 1 }); });
    } else if (k === "libros") {
      (S.books || []).forEach(function (x, j) { out.push({ slug: x.id || "", titulo: x.title, subtitulo: x.subtitle || "", descripcion: x.description || "", estado: x.status || "", anio: x.year || "", etiquetas: (x.tags || []).join(", "), portada: x.cover || "", archivo: x.file || "", paginas: x.pages || "", orden: j * 10, publicado: 1 }); });
    } else if (k === "ruta") {
      var R = S.ruta || {};
      [["now", "ahora"], ["next", "siguiente"], ["done", "hecho"]].forEach(function (c) { (R[c[0]] || []).forEach(function (x, j) { out.push({ tipo: c[1], texto: typeof x === "string" ? x : x.t, progreso: typeof x === "string" ? (c[1] === "hecho" ? 100 : 0) : x.p || 0, orden: j * 10, publicado: 1 }); }); });
    }
    else if (k === "proyectos") {
      (S.projects || []).forEach(function (x, j) { out.push({ slug: x.id || "", titulo: x.title, icono: x.icon || "pets", categoria: x.category || "", descripcion: x.description || "", descripcion_larga: x.longDescription || "", etiquetas: (x.tags || []).join(", "), estado: x.status || "", actualizado: x.lastUpdated || "", progreso: x.progress == null ? "" : x.progress, enlaces: (x.links || []).map(function (l) { return [l.label || l.text || "", l.url || "", l.icon || ""].join(" | ").replace(/ \| $/, ""); }).join("\n"), orden: j * 10, publicado: 1 }); });
    } else if (k === "redes") {
      (S.social || []).forEach(function (x, j) { out.push({ nombre: x.name, url: x.url, icono: x.icon || "link", nota: x.note || "", orden: j * 10, publicado: 1 }); });
    } else if (k === "versiones") {
      ((S.ruta && S.ruta.versions) || []).forEach(function (x, j) { out.push({ version: x.v, nombre: x.name, cuando: x.when || "", actual: x.now ? 1 : 0, detalle: (x.items || []).map(function (i) { return i[0] + " | " + i[1]; }).join("\n"), orden: j * 10, publicado: 1 }); });
    }
    return out.filter(function (r) { return r.titulo || r.texto || r.src || r.nombre || r.version; });
  }
  function importList(k) {
    loadSite().then(function () {
      var rows = rowsFrom(k);
      if (!rows.length) return toast("El archivo content.js no tiene " + ENT[k].label.toLowerCase() + " para importar.", "err");
      var already = meta && meta.tablas[k].total;
      confirmDlg("Importar " + ENT[k].label.toLowerCase(), "Se copiarán " + rows.length + " elementos del archivo al panel" + (already ? " (ya hay " + already + " en el panel; se añadirán, revisa que no queden repetidos)" : "") + ". La lista pasará a \"Solo el panel\".", "Importar").then(function (ok) {
        if (!ok) return;
        api("/api/admin/data", { method: "POST", json: { t: k, op: "import", rows: rows } }).then(function (r) {
          if (!r.ok) return toast(errText(r), "err");
          setSetting("fuente_" + k, "d1").then(function () { toast("Importados " + r.imported + " elementos"); loadMeta().then(function () { go(view); }); });
        });
      });
    });
  }

  /* ---------- Listas genéricas ---------- */
  function hoyLocal() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  var VER_SITIO = { novedades: "/novedades", proyectos: "/#proyectos", libros: "/#libros", galeria: "/#galeria", avances: "/#avances", redes: "/links" };
  function listView(name, embed) {
    return function (V) {
      var E = ENT[name], items = [], q = "", flt = "todos";
      var search = h("input", { type: "search", placeholder: "Buscar en " + E.label.toLowerCase() + "...", "aria-label": "Buscar", oninput: function () { q = search.value.toLowerCase(); paint(); } });
      var count = h("span", { class: "count" });
      var seg = h("div", { class: "seg", role: "group", "aria-label": "Filtro" }, [["todos", "Todos"], ["pub", "Publicados"], ["bor", "Borradores"]].map(function (f) {
        return h("button", { type: "button", "aria-pressed": f[0] === "todos", onclick: function (e) { flt = f[0]; seg.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b === e.currentTarget)); }); paint(); } }, f[1]);
      }));
      var list = h("div", { class: name === "galeria" ? "gal" : "rows" });
      var add = function () { openEditor(name, null, reload, items.length); };
      var addBtn = btn((E.m ? "Nuevo " : "Nueva ") + E.one, { cls: "filled", icon: "add", on: add });
      if (!embed) { addFn = add; $("#topacts").appendChild(addBtn); V.innerHTML = ""; }
      var extra = null;
      if (name === "galeria") extra = dropZone(reload);
      var help = E.help ? h("details", { class: "help" }, h("summary", {}, ic("help", "sm"), "Cómo funciona esta sección"), h("p", { text: E.help })) : null;
      [help, modeNote(name), extra].forEach(function (n) { if (n) V.appendChild(n); });
      V.append(h("div", { class: "tools" }, h("div", { class: "search" }, ic("search", "sm"), search), seg, embed ? addBtn : null, VER_SITIO[name] ? h("a", { class: "btn ghost sm", href: VER_SITIO[name], target: "_blank", rel: "noopener" }, ic("open_in_new", "sm"), "Ver en el sitio") : null, count), list);
      loadSite().then(reload);
      function reload() { list.innerHTML = ""; list.appendChild(skeleton()); api("/api/admin/data?t=" + name).then(function (d) { if (!d.ok) { list.innerHTML = ""; list.appendChild(h("div", { class: "alert err" }, ic("close"), h("div", { text: errText(d) }))); return; } items = d.items; paint(); }); }
      function paint() {
        var shown = items.filter(function (r) {
          if (flt === "pub" && !r.publicado) return false; if (flt === "bor" && r.publicado) return false;
          return !q || JSON.stringify(r).toLowerCase().indexOf(q) >= 0;
        });
        list.innerHTML = ""; count.textContent = shown.length + " de " + items.length;
        if (!shown.length) { list.className = "rows"; list.appendChild(items.length ? empty("history", "Nada coincide", "Prueba con otra búsqueda o filtro.") : empty(E.icon, "Aquí todavía no hay nada", "Crea " + (name === "galeria" ? "una imagen" : "el primero") + (rowsFrom(name).length ? " o copia al panel lo que ya hay en el archivo del sitio." : "."), h("div", { class: "tools", style: "justify-content:center;margin:12px 0 0" }, btn((E.m ? "Nuevo " : "Nueva ") + E.one, { cls: "filled", icon: "add", on: add }), rowsFrom(name).length ? btn("Traer lo del archivo", { cls: "outline", icon: "upload", on: function () { importList(name); } }) : null))); return; }
        list.className = name === "galeria" ? "gal" : "rows";
        shown.forEach(function (r) { list.appendChild(name === "galeria" ? tile(r) : row(r)); });
      }
      function move(r, dir) {
        var ids = items.map(function (x) { return x.id; }), i = ids.indexOf(r.id), j = i + dir; if (j < 0 || j >= ids.length) return;
        ids.splice(j, 0, ids.splice(i, 1)[0]);
        api("/api/admin/data", { method: "POST", json: { t: name, op: "reorder", ids: ids } }).then(function (x) { if (x.ok) reload(); else toast(errText(x), "err"); });
      }
      function togglePub(r) { api("/api/admin/data", { method: "POST", json: { t: name, op: "publish", ids: [r.id], value: r.publicado ? 0 : 1 } }).then(function (x) { if (x.ok) { toast(r.publicado ? "Pasó a borrador" : "Publicado"); reload(); loadMeta(); } else toast(errText(x), "err"); }); }
      function del(r) { confirmDlg("Borrar", "Se borrará \"" + ((E.title ? E.title(r) : r.alt || r.src) || "este elemento") + "\". Podrás recuperarlo desde la papelera durante 30 días.", "Borrar", true).then(function (ok) { if (ok) api("/api/admin/data", { method: "POST", json: { t: name, op: "delete", id: r.id } }).then(function (x) { if (x.ok) { reload(); loadMeta(); toast("Borrado", "ok", x.papelera ? { label: "Deshacer", fn: function () { api("/api/admin/data", { method: "POST", json: { t: "papelera", op: "restore", id: x.papelera } }).then(function (y) { if (y.ok) { toast("Recuperado"); reload(); loadMeta(); } else toast(errText(y), "err"); }); } } : null); } else toast(errText(x), "err"); }); }); }
      function duplicar(r) {
        var c = Object.assign({}, r); delete c.id; c.publicado = 0; c.publicar_en = "";
        ["titulo", "nombre", "texto"].some(function (k) { if (typeof c[k] === "string" && c[k]) { c[k] += " (copia)"; return true; } });
        openEditor(name, c, reload, items.length);
      }
      function acts(r, withMove) {
        var a = h("div", { class: "acts" });
        if (withMove) a.append(btn("", { cls: "ghost icon sm", icon: "arrow_upward", title: "Subir", on: function () { move(r, -1); } }), btn("", { cls: "ghost icon sm", icon: "arrow_downward", title: "Bajar", on: function () { move(r, 1); } }));
        a.append(btn("", { cls: "ghost icon sm", icon: "visibility", title: r.publicado ? "Pasar a borrador" : "Publicar", on: function () { togglePub(r); } }),
          btn("", { cls: "ghost icon sm", icon: "copy", title: "Duplicar", on: function () { duplicar(r); } }),
          btn("", { cls: "ghost icon sm", icon: "edit", title: "Editar", on: function () { openEditor(name, r, reload, items.indexOf(r)); } }),
          btn("", { cls: "ghost icon sm", icon: "delete", title: "Borrar", on: function () { del(r); } }));
        return a;
      }
      function row(r) {
        var lead = h("div", { class: "lead" + (E.tone ? " tone-" + TONES[items.indexOf(r) % 3] : "") }); if (E.thumb && r[E.thumb]) lead.appendChild(h("img", { src: r[E.thumb], alt: "", loading: "lazy" })); else lead.appendChild(ic(E.icon));
        var m = h("div", { class: "meta" }, E.meta(r).filter(Boolean).map(function (x) { return h("span", { class: "pill", text: String(x) }); }), r.publicado ? (r.publicar_en && r.publicar_en > hoyLocal() ? h("span", { class: "pill sched", text: "Programada · " + r.publicar_en }) : null) : h("span", { class: "pill draft", text: "Borrador" }));
        var body = h("button", { class: "body", type: "button", onclick: function () { openEditor(name, r, reload, items.indexOf(r)); } }, h("div", { class: "rt", text: E.title(r) || "(sin título)" }), E.sub(r) ? h("div", { class: "rs", text: E.sub(r) }) : null, m);
        return h("div", { class: "row" + (r.publicado ? "" : " draft") }, lead, body, acts(r, E.order));
      }
      var dragId = null;
      function tile(r) {
        var pic = h("button", { class: "pic", type: "button", "aria-label": "Editar imagen", onclick: function () { openEditor(name, r, reload); } }, h("img", { src: r.src, alt: r.alt || "", loading: "lazy" }), r.publicado ? null : h("span", { class: "pill draft", text: "Borrador" }), r.alt ? null : h("span", { class: "pill warn no-alt", text: "Sin alt" }));
        var a = h("div", { class: "tact" }, btn("", { cls: "ghost icon sm", icon: "arrow_upward", title: "Antes", on: function () { move(r, -1); } }), btn("", { cls: "ghost icon sm", icon: "arrow_downward", title: "Después", on: function () { move(r, 1); } }),
          btn("", { cls: "ghost icon sm", icon: "visibility", title: "Publicar/ocultar", on: function () { togglePub(r); } }), btn("", { cls: "ghost icon sm", icon: "delete", title: "Borrar", on: function () { del(r); } }));
        var t = h("div", { class: "tile" + (r.publicado ? "" : " draft"), draggable: "true" }, pic, h("div", { class: "cap", text: r.leyenda || r.alt || "" }), a);
        t.addEventListener("dragstart", function (e) { dragId = r.id; t.classList.add("arrastrando"); if (e.dataTransfer) { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(r.id)); } });
        t.addEventListener("dragend", function () { t.classList.remove("arrastrando"); });
        t.addEventListener("dragover", function (e) { if (dragId != null) e.preventDefault(); });
        t.addEventListener("drop", function (e) {
          e.preventDefault(); if (dragId == null || dragId === r.id) return;
          var ids = items.map(function (x) { return x.id; }); ids.splice(ids.indexOf(r.id), 0, ids.splice(ids.indexOf(dragId), 1)[0]); dragId = null;
          api("/api/admin/data", { method: "POST", json: { t: name, op: "reorder", ids: ids } }).then(function (x) { if (x.ok) reload(); else toast(errText(x), "err"); });
        });
        return t;
      }
    };
  }
  function modeNote(name) {
    var m = modeOf(name), n = meta && meta.tablas[name] ? meta.tablas[name].total : 0;
    if (m === "repo") return h("div", { class: "alert" }, ic("tune"), h("div", {}, "Esta lista está en modo ", h("b", { text: "solo archivo" }), ": lo que crees aquí no se verá en el sitio hasta cambiarla a \"Archivo + panel\" o \"Solo el panel\" en el Resumen."));
    if (m === "mezcla" && name === "proyectos" && n) return h("div", { class: "alert ok" }, ic("check"), h("div", { text: "Modo mezcla: se muestran los proyectos del archivo y los de este panel (si comparten identificador, manda el del panel)." }));
    if (m === "mezcla" && name !== "ruta" && name !== "redes" && name !== "versiones" && name !== "proyectos") return h("div", { class: "alert ok" }, ic("check"), h("div", { text: "Modo mezcla: el sitio muestra lo del archivo y lo que crees aquí. Si quieres editar también lo antiguo, impórtalo desde el Resumen." }));
    return null;
  }
  function dropZone(done) {
    var file = h("input", { type: "file", multiple: true, accept: "image/*", class: "sr", tabindex: "-1" });
    var keep = h("input", { type: "checkbox" });
    var z = h("div", { class: "drop", style: "margin-bottom:16px", tabindex: "0", role: "button", "aria-label": "Subir imágenes", onclick: function (e) { if (e.target !== keep && e.target.tagName !== "LABEL") file.click(); }, onkeydown: function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); file.click(); } } },
      h("strong", { text: "Arrastra imágenes aquí o toca para elegirlas" }), h("span", { class: "small", text: "Se suben y se añaden a la galería; luego puedes ponerles texto alternativo." }),
      h("div", { style: "margin-top:8px" }, h("label", { class: "check keep small", style: "justify-content:center", onclick: function (e) { e.stopPropagation(); } }, keep, "Conservar sin tocar (pixel art)")), file);
    function many(files) {
      files = Array.prototype.filter.call(files, function (f) { return /^image\//.test(f.type); }); if (!files.length) return;
      var i = 0, ok = 0; z.classList.add("is-busy");
      (function next() {
        if (i >= files.length) { z.classList.remove("is-busy"); toast(ok + " de " + files.length + " imágenes añadidas"); loadMeta(); return done(); }
        var f = files[i++]; toast("Subiendo " + f.name + " (" + i + "/" + files.length + ")");
        upload(f, keep.checked).then(function (d) {
          return api("/api/admin/data", { method: "POST", json: { t: "galeria", op: "save", row: { src: d.url, alt: f.name.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " "), leyenda: "", orden: -Date.now() % 100000, publicado: 1 } } });
        }).then(function (r) { if (r && r.ok) ok++; else if (r) toast(errText(r), "err"); }).catch(function (e) { toast(e.message, "err"); }).then(next);
      })();
    }
    file.addEventListener("change", function () { many(file.files); file.value = ""; });
    ["dragenter", "dragover"].forEach(function (ev) { z.addEventListener(ev, function (e) { e.preventDefault(); z.classList.add("over"); }); });
    ["dragleave", "drop"].forEach(function (ev) { z.addEventListener(ev, function (e) { e.preventDefault(); z.classList.remove("over"); }); });
    z.addEventListener("drop", function (e) { many(e.dataTransfer.files); });
    return z;
  }
  VIEWS.novedades = listView("novedades"); VIEWS.avances = listView("avances"); VIEWS.galeria = listView("galeria"); VIEWS.libros = listView("libros");
  VIEWS.papelera = function (V) {
    V.innerHTML = ""; var box = h("div", { class: "rows" });
    var vaciar = btn("Vaciar papelera", { cls: "outline", icon: "delete", on: function () { confirmDlg("Vaciar papelera", "Se borrará todo lo que hay aquí. Esto sí es definitivo.", "Vaciar", true).then(function (ok) { if (ok) api("/api/admin/data", { method: "POST", json: { t: "papelera", op: "empty" } }).then(function (x) { if (x.ok) { toast("Papelera vacía"); load(); } else toast(errText(x), "err"); }); }); } });
    V.append(h("p", { class: "hint", text: "Lo que borras en el panel se guarda aquí 30 días y puedes recuperarlo con su contenido original." }), h("div", { class: "tools" }, vaciar), box);
    function nombre(it) { var f = it.fila || {}, e = ENT[it.tabla]; return (e && e.title ? e.title(f) : "") || f.titulo || f.nombre || f.texto || f.alt || f.src || "(sin título)"; }
    function load() {
      box.innerHTML = ""; box.appendChild(skeleton());
      api("/api/admin/data?t=papelera").then(function (d) {
        box.innerHTML = ""; if (!d.ok) { box.appendChild(h("div", { class: "alert err", text: errText(d) })); return; }
        if (!d.items.length) { box.appendChild(empty("delete", "La papelera está vacía", "Lo que borres aparecerá aquí durante 30 días.")); return; }
        d.items.forEach(function (it) {
          var e = ENT[it.tabla] || {}, dias = Math.max(0, 30 - Math.floor((Date.now() - it.borrado) / 86400000));
          box.appendChild(h("div", { class: "row" }, h("div", { class: "lead" }, ic(e.icon || "delete")),
            h("div", { class: "body" }, h("div", { class: "rt", text: nombre(it) }), h("div", { class: "rs", text: (e.label || it.tabla) + " · se elimina en " + dias + " días" })),
            h("div", { class: "acts" }, btn("Recuperar", { cls: "tonal sm", icon: "history", on: function () { api("/api/admin/data", { method: "POST", json: { t: "papelera", op: "restore", id: it.id } }).then(function (x) { if (x.ok) { toast("Recuperado"); load(); loadMeta(); } else toast(errText(x), "err"); }); } }),
              btn("", { cls: "ghost icon sm", icon: "close", title: "Eliminar para siempre", on: function () { api("/api/admin/data", { method: "POST", json: { t: "papelera", op: "delete", id: it.id } }).then(function (x) { if (x.ok) load(); }); } }))));
        });
      });
    }
    load();
  };
  VIEWS.estadisticas = function (V) {
    V.innerHTML = ""; V.appendChild(skeleton());
    api("/api/admin/data?t=estadisticas").then(function (d) {
      V.innerHTML = ""; if (!d.ok) { V.appendChild(h("div", { class: "alert err", text: errText(d) })); return; }
      var max = Math.max.apply(null, d.dias.map(function (x) { return x.v; }).concat([1])), hoy = d.dias[d.dias.length - 1];
      var NOM = { "/": "Inicio", "/links": "Enlaces", "/novedades": "Novedades", "/404": "Página no encontrada", "/otra": "Otras rutas" };
      var kpi = function (n, t) { return h("div", { class: "kpi" }, h("b", { text: String(n) }), h("span", { text: t })); };
      V.appendChild(h("div", { class: "kpis" }, kpi(hoy.v, "visitas hoy"), kpi(hoy.u, "visitantes hoy"), kpi(d.v30, "visitas en 30 días"), kpi(d.caricias, "caricias a la mascota")));
      var bars = h("div", { class: "gbars", role: "img", "aria-label": "Visitas de los últimos 14 días: " + d.dias.map(function (x) { return x.d.slice(5) + " " + x.v; }).join(", ") });
      d.dias.forEach(function (x) {
        bars.appendChild(h("div", { class: "gbar", title: x.d + ": " + x.v + " visitas, " + x.u + " visitantes" },
          h("i", { style: "height:" + Math.round(x.v / max * 100) + "%" }), h("span", { text: x.d.slice(8) })));
      });
      V.append(h("div", { class: "sect-title" }, ic("chart"), "Últimos 14 días"), h("div", { class: "card flat" }, bars));
      var tp = h("div", { class: "card flat" });
      if (!d.top.length) tp.appendChild(h("p", { class: "muted small", text: "Todavía no hay visitas registradas. Aparecerán aquí cuando alguien abra el sitio (tus visitas desde este navegador no se cuentan)." }));
      d.top.forEach(function (x) { tp.appendChild(h("div", { class: "toprow" }, h("span", { text: NOM[x.ruta] || x.ruta }), h("b", { text: String(x.n) }))); });
      V.append(h("div", { class: "sect-title" }, ic("apps"), "Páginas más vistas (30 días)"), tp);
      V.appendChild(h("p", { class: "muted small", text: "Estadísticas anónimas: sin cookies, sin guardar la IP y sin contar a quien activa \"No rastrear\". Los visitantes únicos se calculan por día con una huella que cambia cada día, así que no se puede seguir a nadie de un día para otro. Los mensajes del buzón publicados: " + d.mensajes.ok + "." }));
    });
  };
  VIEWS.proyectos = listView("proyectos"); VIEWS.versiones = listView("versiones"); VIEWS.fechas = listView("fechas");

  /* ---------- Ruta (tablero) ---------- */
  VIEWS.ruta = function (V) {
    var cols = [["ahora", "Ahora"], ["siguiente", "Próximamente"], ["hecho", "Hecho"]], items = [];
    addFn = function () { openEditor("ruta", null, reload); };
    $("#topacts").appendChild(btn("Nuevo elemento", { cls: "filled", icon: "add", on: addFn }));
    function reload() { api("/api/admin/data?t=ruta").then(function (d) { if (!d.ok) { V.innerHTML = ""; V.appendChild(h("div", { class: "alert err" }, errText(d))); return; } items = d.items; paint(); }); }
    function paint() {
      V.innerHTML = ""; V.appendChild(modeNote("ruta") || document.createComment(""));
      var kan = h("div", { class: "kan" });
      cols.forEach(function (c) {
        var its = items.filter(function (x) { return x.tipo === c[0]; });
        var col = h("div", { class: "col" }, h("header", {}, c[1], h("span", { class: "badge", text: its.length })));
        its.forEach(function (r, i) {
          function mv(dir) { var ids = its.map(function (x) { return x.id; }), j = i + dir; if (j < 0 || j >= ids.length) return; ids.splice(j, 0, ids.splice(i, 1)[0]); api("/api/admin/data", { method: "POST", json: { t: "ruta", op: "reorder", ids: ids } }).then(reload); }
          col.appendChild(h("div", { class: "item" + (r.publicado ? "" : " draft") },
            h("button", { class: "t", type: "button", onclick: function () { openEditor("ruta", r, reload); } }, r.texto),
            c[0] !== "hecho" ? h("div", { class: "bar-l" }, h("div", { class: "bar" }, h("i", { style: "width:" + (r.progreso || 0) + "%" })), (r.progreso || 0) + "%") : null,
            h("div", { class: "acts" }, btn("", { cls: "ghost icon sm", icon: "arrow_upward", title: "Subir", on: function () { mv(-1); } }), btn("", { cls: "ghost icon sm", icon: "arrow_downward", title: "Bajar", on: function () { mv(1); } }),
              btn("", { cls: "ghost icon sm", icon: "edit", title: "Editar", on: function () { openEditor("ruta", r, reload); } }),
              btn("", { cls: "ghost icon sm", icon: "delete", title: "Borrar", on: function () { confirmDlg("Borrar", "Se borrará \"" + r.texto + "\".", "Borrar", true).then(function (ok) { if (ok) api("/api/admin/data", { method: "POST", json: { t: "ruta", op: "delete", id: r.id } }).then(reload); }); } }))));
        });
        col.appendChild(btn("Añadir", { cls: "ghost sm add", icon: "add", on: function () { openEditor("ruta", { tipo: c[0] }, reload); } }));
        kan.appendChild(col);
      });
      V.appendChild(kan);
    }
    reload();
  };

  /* ---------- Ajustes sueltos: Inicio, Conóceme y Contacto ---------- */
  function settingsView(which) {
    return function (V) {
      Promise.all([api("/api/admin/data?t=ajustes"), loadSite()]).then(function (r) {
        var d = r[0]; V.innerHTML = "";
        if (!d.ok) { V.appendChild(h("div", { class: "alert err" }, errText(d))); return; }
        var v = d.values, S = SITE || {}, ins = {}, st = S.status || {};
        function F(k, label, o) {
          o = o || {}; var inp = o.area ? h("textarea", { id: "a-" + k, rows: o.rows || 7, maxlength: o.max || 200, placeholder: o.ph || "" }) : o.sel ? h("select", { id: "a-" + k }, o.sel.map(function (x) { return h("option", { value: x, text: x }); })) : h("input", { type: o.type || "text", id: "a-" + k, maxlength: o.max || 200, placeholder: o.ph || "" });
          inp.value = v[k] != null ? v[k] : (o.sel ? (o.def || o.sel[0]) : ""); ins[k] = inp;
          return h("div", { class: "field" + (o.full ? " full" : "") }, h("label", { for: "a-" + k, text: label }), inp, o.hint ? h("p", { class: "hint", text: o.hint }) : null);
        }
        function card(title, help, fields) { return h("div", { class: "card" }, h("h2", { text: title }), h("p", { class: "muted small", style: "margin-bottom:12px", text: help }), h("div", { class: "grid2" }, fields)); }
        var cards = [];
        if (which === "inicio") {
          cards.push(card("Portada", "Lo primero que se ve al abrir la página. El título es el nombre del sitio y no se cambia desde aquí.", [F("tagline", "Frase bajo el título", { ph: S.tagline || "", max: 240, full: 1, hint: "Vacío = se usa la frase del archivo. Ahora mismo: " + (S.tagline || "(ninguna)") })]));
          cards.push(card("Estado del sitio", "La línea corta con un icono en el inicio, por ejemplo lo que estás haciendo ahora. Para que se vea, en Resumen pon la fuente de \"Estado\" en \"Panel\".", [F("estado_texto", "Texto", { ph: st.text || "Preparando algo nuevo", max: 140, full: 1 }), F("estado_icono", "Icono", { sel: ICONS, def: st.icon || "code" })]));
          cards.push(card("Aviso temporal", "Un banner cerrable arriba del sitio (por ejemplo \"Mantenimiento el sábado\"). Vacía el texto para quitarlo.", [F("aviso_texto", "Texto del aviso", { max: 200, full: 1 }), F("aviso_url", "Enlace (opcional)", { ph: "https://... o #buzon", max: 300 }), F("aviso_hasta", "Se oculta solo después de", { type: "date", max: 10, hint: "Vacío = sin fecha de fin." })]));
          cards.push(card("Zona horaria", "Para que lo programado salga a tu hora. Colombia es -5. Vacío = hora universal.", [F("zona_horas", "Horas respecto a UTC", { max: 3, ph: "-5" })]));
        } else if (which === "conoceme") {
          cards.push(card("Ahora mismo", "Una página corta (/ahora) con lo que estás haciendo en este momento. Una línea por cosa, con el formato \"Etiqueta | Texto\", por ejemplo \"Leyendo | Un libro\". Vacío = la página dice que aún no hay nada.", [F("ahora_items", "Qué estás haciendo", { area: 1, rows: 6, max: 2000, full: 1, ph: "Leyendo | ...\nEscribiendo | ...\nJugando | ..." }), F("ahora_fecha", "Actualizado el", { type: "date", max: 10, hint: "Opcional. Si lo dejas vacío no se muestra fecha." })]));
          cards.push(card("Quién eres", "El puesto o descripción corta que sale bajo tu nombre. Si lo dejas vacío se usa el del archivo del sitio.", [F("rol", "Rol", { max: 200, full: 1, ph: S.role || "", hint: "Ejemplo: Creador de contenido · Desarrollador · Escritor." })]));
          cards.push(card("Acerca de mí", "Si escribes aquí, reemplaza la biografía y las habilidades del repositorio. Separa los párrafos con una línea en blanco; una habilidad por línea. Vacío = se usa lo del repositorio.", [F("acerca_texto", "Biografía", { area: 1, max: 4000, full: 1, ph: (S.bio || []).join("\n\n") }), F("acerca_habilidades", "Habilidades", { area: 1, max: 1200, full: 1, ph: (S.skills || []).join("\n") })]));
        } else {
          cards.push(card("Contacto", "Si pones un correo, el buzón ofrece también la opción de escribirte por email.", [F("contact_email", "Correo", { type: "email", max: 120, ph: "tu@correo.com" }), F("contact_subject", "Asunto predeterminado", { max: 120, ph: (S.contact && S.contact.subject) || "Mensaje desde Zoren's Place" })]));
        }
        function save() {
          var vals = {}; Object.keys(ins).forEach(function (k) { vals[k] = ins[k].value.trim(); });
          api("/api/admin/data", { method: "POST", json: { t: "ajustes", op: "settings", values: vals } }).then(function (x) { if (x.ok) { toast("Guardado. En unos segundos se ve en el sitio."); loadMeta(); } else toast(errText(x), "err"); });
        }
        var form = h("form", { class: "stack", onsubmit: function (e) { e.preventDefault(); save(); } }, cards, h("div", {}, btn("Guardar cambios", { cls: "filled", on: save })));
        V.appendChild(form);
        if (which === "conoceme") {
          V.appendChild(h("div", { class: "sect-title" }, ic("share"), "Mis redes"));
          var box = h("div", { class: "embed" }); V.appendChild(box);
          listView("redes", true)(box);
        }
      });
    };
  }
  VIEWS.inicio = settingsView("inicio"); VIEWS.conoceme = settingsView("conoceme"); VIEWS.ajustes = settingsView("ajustes");

  /* ---------- Buzón ---------- */
  VIEWS.buzon = function (V) {
    var items = [], flt = "pend";
    function reload() { api("/api/admin/guestbook").then(function (d) { if (!d.ok) { V.innerHTML = ""; V.appendChild(h("div", { class: "alert err" }, errText(d))); return; } items = d.items; paint(); loadMeta(); }); }
    function act(id, action) { return api("/api/admin/guestbook", { method: "POST", json: { id: id, action: action } }); }
    function paint() {
      V.innerHTML = "";
      var pend = items.filter(function (m) { return !m.approved; });
      var seg = h("div", { class: "seg", role: "group" }, [["pend", "Pendientes"], ["pub", "Publicados"], ["todos", "Todos"]].map(function (f) { return h("button", { type: "button", "aria-pressed": f[0] === flt, onclick: function () { flt = f[0]; paint(); } }, f[1]); }));
      V.appendChild(h("div", { class: "tools" }, seg, pend.length ? btn("Aprobar todos (" + pend.length + ")", { cls: "tonal sm", icon: "check", on: function () { Promise.all(pend.map(function (m) { return act(m.id, "approve"); })).then(function () { toast("Aprobados"); reload(); }); } }) : null, h("span", { class: "count", text: items.length + " mensajes" })));
      var shown = items.filter(function (m) { return flt === "todos" || (flt === "pend" ? !m.approved : !!m.approved); });
      if (!shown.length) { V.appendChild(empty("mail", flt === "pend" ? "Nada pendiente" : "Sin mensajes", "Cuando alguien escriba en el buzón aparecerá aquí.")); return; }
      var rows = h("div", { class: "rows" });
      shown.forEach(function (m) {
        var date = new Date((m.created_at > 1e12 ? m.created_at : m.created_at * 1000)); var ds = isNaN(date) ? "" : date.toLocaleString("es", { dateStyle: "medium", timeStyle: "short" });
        rows.appendChild(h("div", { class: "msg" + (m.approved ? "" : " pending") }, h("div", { class: "h" }, h("b", { text: m.name || "Anónimo" }), h("time", { text: ds }), h("span", { class: "pill " + (m.approved ? "ok" : "warn"), text: m.approved ? "Publicado" : "Pendiente" })), h("p", { text: m.message }),
          h("div", { class: "acts" }, m.approved ? btn("Ocultar", { cls: "outline sm", icon: "visibility", on: function () { act(m.id, "hide").then(reload); } }) : btn("Aprobar", { cls: "filled sm", icon: "check", on: function () { act(m.id, "approve").then(reload); } }),
            btn("Borrar", { cls: "ghost sm", icon: "delete", on: function () { confirmDlg("Borrar mensaje", "Se borrará el mensaje de " + (m.name || "Anónimo") + ".", "Borrar", true).then(function (ok) { if (ok) act(m.id, "delete").then(reload); }); } }))));
      });
      V.appendChild(rows);
    }
    reload();
  };

  /* ---------- Archivos ---------- */
  VIEWS.archivos = function (V) {
    var file = h("input", { type: "file", multiple: true, accept: "image/*,application/pdf", class: "sr", tabindex: "-1" });
    $("#topacts").appendChild(btn("Subir archivo", { cls: "filled", icon: "upload", on: function () { file.click(); } })); $("#topacts").appendChild(file);
    file.addEventListener("change", function () {
      var fs = Array.prototype.slice.call(file.files), p = Promise.resolve(); file.value = "";
      fs.forEach(function (f) { p = p.then(function () { return upload(f, false).then(function () { toast("Subido " + f.name); }).catch(function (e) { toast(e.message, "err"); }); }); });
      p.then(function () { reload(); loadMeta(); });
    });
    function reload() {
      api("/api/admin/media").then(function (d) {
        V.innerHTML = ""; if (!d.ok) { V.appendChild(h("div", { class: "alert err" }, errText(d))); return; }
        if (!d.items.length) { V.appendChild(empty("folder", "Sin archivos subidos", "Las imágenes y PDF que subas desde el panel aparecen aquí.", btn("Subir archivo", { cls: "filled", icon: "upload", on: function () { file.click(); } }))); return; }
        var g = h("div", { class: "files" });
        d.items.forEach(function (f) {
          var pic = h("div", { class: "pic" }, /^image\//.test(f.tipo) ? h("img", { src: f.url, alt: "", loading: "lazy" }) : ic("pdf", "lg"));
          g.appendChild(h("div", { class: "file" }, pic, h("div", { class: "nm", text: f.nombre }), h("div", { class: "info", text: fmtSize(f.tam) + " · " + f.almacen.toUpperCase() }),
            h("div", { class: "acts" }, btn("Copiar URL", { cls: "tonal sm", on: function () { var u = location.origin + f.url; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { toast("URL copiada"); }, function () { window.prompt("Copia la URL:", u); }); } }),
              btn("", { cls: "ghost icon sm", icon: "delete", title: "Borrar", on: function () { confirmDlg("Borrar archivo", "Si algo del sitio usa " + f.nombre + ", dejará de verse.", "Borrar", true).then(function (ok) { if (ok) api("/api/admin/media?id=" + f.id, { method: "DELETE" }).then(function (x) { if (x.ok) { toast("Borrado"); reload(); loadMeta(); } else toast(errText(x), "err"); }); }); } }))));
        });
        V.appendChild(g);
      });
    }
    reload();
  };

  /* ---------- Arranque ---------- */
  function boot() {
    return loadMeta().then(function (d) {
      $("#boot").hidden = true;
      if (!d.ok) {
        if (d._status === 401) { showLogin(tok ? "La contraseña no es válida." : ""); return false; }
        showLogin(errText(d)); return false;
      }
      $("#login").hidden = true; $("#app").hidden = false;
      buildApp(); setBadges();
      var v = (location.hash || "").slice(1); go(VIEWS[v] ? v : "resumen"); return true;
    });
  }
  document.addEventListener("keydown", function (e) {
    var tg = e.target, typing = tg && /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName);
    if (typing || e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
    if (e.key === "/") { var s = $(".search input"); if (s) { e.preventDefault(); s.focus(); } }
    if (e.key === "n" && addFn) { e.preventDefault(); addFn(); }
  });
  try { tok = sessionStorage.getItem("cp-admin") || localStorage.getItem("cp-admin") || ""; } catch (e) {}
  if (tok) boot(); else showLogin("");
})();
