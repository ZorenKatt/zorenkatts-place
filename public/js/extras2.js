/* Extras: chistes y reacciones de la mascota, menú contextual y desplegable de redes. */
(function () {
  "use strict";
  var CP = window.CP || {}, root = document.documentElement;
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function pet() { return CP.pet || null; }
  function say(t, ms) { var p = pet(); if (p && p.say) p.say(t, ms || 2400); }
  function trick(n) { var p = pet(); return p && p.trick ? p.trick(n) : false; }

  /* ---------- Opciones nuevas en el menu de la mascota ---------- */
  var JOKES = ["¿Cuál es el colmo de un gato? Tener siete vidas y gastarlas todas el lunes.", "Mi hobby es tirar cosas de la mesa. Se llama física aplicada.", "Dormí 16 horas. Fue un día productivo.", "¿Qué le dice un gato a otro? ¡Miau-ndo!", "Un violín tiene cuerdas; un gato, bigotes. Los dos vibran.", "Si cabe en una caja, es mío. Si no cabe, también."];
  var TIPS = ["Consejo: si no sabes qué hacer, siéntate sobre el teclado.", "Consejo: estírate. Yo lo hago cada cinco minutos.", "Consejo: toma agüita y descansa la vista.", "Consejo: una siesta al sol arregla casi todo.", "Consejo: las cajas siempre son buena idea."];
  CP.petItems = [
    ["Contar un chiste", "campaign", function () { say(pick(JOKES), 4200); trick("wiggle"); }],
    ["Pedir un consejo", "auto_stories", function () { say(pick(TIPS), 4200); trick("wave"); }]
  ];

  /* ---------- Reacciones de la mascota a lo que pasa ---------- */
  var lastSay = 0;
  function maybe(text, p, tr) { var n = Date.now(); if (n - lastSay < 22000 || Math.random() > (p == null ? 0.6 : p)) return; lastSay = n; say(text); if (tr) trick(tr); }
  var SEC = { novedades: ["¿Qué hay de nuevo? Mrrp.", "wave"], proyectos: ["Cuántos proyectos… ¡y ninguno es una caja!", "wiggle"], libros: ["Shhh… hay libros aquí.", "loaf"], galeria: ["Pronto habrá fotos. ¡Quiero salir!", "hop"], avances: ["Aquí se ve todo lo que se está cocinando.", "wiggle"], buzon: ["¿Vas a escribir? ¡Deja un mensaje!", "wave"] };
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && SEC[e.target.id]) maybe(SEC[e.target.id][0], 0.5, SEC[e.target.id][1]); }); }, { threshold: 0.55 });
    setTimeout(function () { Array.prototype.forEach.call(document.querySelectorAll(".section[id]"), function (n) { io.observe(n); }); }, 3000);
    var ft = document.querySelector(".footer");
    if (ft) new IntersectionObserver(function (es) { if (es[0].isIntersecting) maybe("¡Llegaste hasta el final! Mrrp.", 0.7, "stretch"); }, { threshold: 0.6 }).observe(ft);
  }
  /* Cambio de estilo */
  new MutationObserver(function () {
    lastSay = 0;
    if (root.getAttribute("data-tema") === "retro") maybe("¡Todo en blanco y negro! Parezco de película muda.", 1, "shock"); else maybe("¡Vuelven los colores! Mrrp.", 1, "hop");
  }).observe(root, { attributes: true, attributeFilter: ["data-tema"] });
  /* Reaccion en el buzon */
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".rx-b");
    if (b && b.classList.contains("on")) { lastSay = 0; maybe(pick(["¡Gracias por la reacción!", "Mrrp, me gusta esa.", "¡Eso! Más cariño."]), 0.8, "hop"); }
    var br = e.target.closest && e.target.closest(".brand");
    if (br) trick("wave");
  }, true);
  /* Vuelves a la pestana */
  var away = 0;
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) away = Date.now();
    else if (away && Date.now() - away > 20000) { lastSay = 0; maybe(pick(["¡Volviste! Te extrañé.", "¿Dónde andabas? Mrrp."]), 1, "wave"); }
  });
  /* Aburrimiento: si nadie hace nada en un minuto */
  var idleAt = Date.now(), yawned = false;
  ["pointerdown", "keydown", "scroll", "touchstart"].forEach(function (ev) { addEventListener(ev, function () { idleAt = Date.now(); yawned = false; }, { passive: true }); });
  setInterval(function () {
    if (!yawned && Date.now() - idleAt > 60000 && !document.hidden) { yawned = true; lastSay = 0; maybe(pick(["*bosteza* Aaaah…", "¿Seguimos? Mrrp.", "Me estoy quedando dormido…"]), 1, "stretch"); }
    var h = new Date().getHours();
    if (h >= 23 || h < 5) maybe("Ya es tarde… ¿no deberías dormir? Mrrp.", 0.04);
  }, 30000);
  /* Doble toque = estornudo */
  document.addEventListener("dblclick", function (e) { if (e.target.closest && e.target.closest(".pet")) { trick("sneeze"); say("¡Achís!", 1200); } });

  /* ---------- Menu contextual (clic derecho o pulsacion larga) ---------- */
  var cm = null;
  function closeCtx() { if (cm) { cm.remove(); cm = null; } document.removeEventListener("pointerdown", outside, true); document.removeEventListener("keydown", esc, true); }
  function outside(e) { if (cm && !cm.contains(e.target)) closeCtx(); }
  function esc(e) { if (e.key === "Escape") closeCtx(); }
  function openCtx(x, y, title, items) {
    closeCtx();
    cm = document.createElement("div"); cm.className = "ctx-menu"; cm.setAttribute("role", "menu");
    cm.innerHTML = '<p class="ctx-t">' + title + "</p>";
    items.forEach(function (it) {
      var b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "menuitem");
      b.innerHTML = (CP.icon ? CP.icon(it[1]) : "") + "<span>" + it[0] + "</span>";
      b.addEventListener("click", function () { closeCtx(); it[2](); });
      cm.appendChild(b);
    });
    document.body.appendChild(cm);
    var w = cm.offsetWidth, h = cm.offsetHeight;
    cm.style.left = Math.max(8, Math.min(innerWidth - w - 8, x)) + "px"; cm.style.top = Math.max(8, Math.min(innerHeight - h - 8, y)) + "px";
    var f = cm.querySelector("button"); if (f) f.focus({ preventScroll: true });
    setTimeout(function () { document.addEventListener("pointerdown", outside, true); document.addEventListener("keydown", esc, true); }, 0);
  }
  function copy(t, ok) { try { navigator.clipboard.writeText(t).then(function () { if (CP.toast) CP.toast(ok, 2400); }); } catch (e) { if (CP.toast) CP.toast("No se pudo copiar.", 2400); } }
  document.addEventListener("contextmenu", function (e) {
    var t = e.target; if (!t.closest) return;
    var msg = t.closest(".msg-item"), card = t.closest(".strip-card, .dock-item"), proj = t.closest(".project");
    if (msg) {
      e.preventDefault();
      var tx = (msg.querySelector(".msg-text") || {}).textContent || "";
      openCtx(e.clientX, e.clientY, "Mensaje", [["Copiar mensaje", "mail", function () { copy(tx, "Mensaje copiado."); }], ["Darle un corazón", "favorite", function () { var b = msg.querySelector('.rx-b[data-i="0"]'); if (b && !b.classList.contains("on")) b.click(); }], ["Que la mascota lo lea", "pets", function () { say(tx.slice(0, 90), 4200); trick("wave"); }]]);
    } else if (card) {
      e.preventDefault();
      var href = card.getAttribute("href") || "#"; var nm = (card.querySelector("b, strong, h3") || card).textContent.trim().split("\n")[0].slice(0, 24);
      openCtx(e.clientX, e.clientY, nm, [["Abrir sección", "arrow_forward", function () { card.click(); }], ["Copiar enlace", "link", function () { copy(location.origin + "/" + href, "Enlace copiado."); }]]);
    } else if (proj) {
      e.preventDefault();
      openCtx(e.clientX, e.clientY, "Proyecto", [["Ver detalles", "arrow_forward", function () { proj.click(); }], ["Copiar enlace del sitio", "link", function () { copy(location.href, "Enlace copiado."); }]]);
    }
  });

  /* ---------- Redes: desplegable en el pie de pagina ---------- */
  function socials() {
    var box = document.getElementById("footer-social"); if (!box || box.dataset.pop || !box.children.length) return;
    box.dataset.pop = "1";
    var wrap = document.createElement("div"); wrap.className = "pop-wrap soc-pop";
    var btn = document.createElement("button"); btn.type = "button"; btn.className = "pop-btn btn tonal"; btn.setAttribute("aria-expanded", "false");
    btn.innerHTML = (CP.icon ? CP.icon("share") : "") + "<span>Redes</span>" + (CP.icon ? CP.icon("expand_more") : "");
    var pop = document.createElement("div"); pop.className = "pop";
    while (box.firstChild) pop.appendChild(box.firstChild);
    wrap.appendChild(btn); wrap.appendChild(pop); box.appendChild(wrap);
    function set(o) { pop.classList.toggle("on", o); btn.setAttribute("aria-expanded", String(o)); wrap.classList.toggle("open", o); }
    btn.addEventListener("click", function (e) { e.stopPropagation(); set(!pop.classList.contains("on")); });
    document.addEventListener("click", function (e) { if (!wrap.contains(e.target)) set(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
  }
  var tries = 0, iv = setInterval(function () { socials(); if (++tries > 20 || (document.getElementById("footer-social") || {}).dataset && document.getElementById("footer-social").dataset.pop) clearInterval(iv); }, 400);
})();
