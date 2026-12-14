/* Panel lateral (botón de las tres líneas): ajustes, buscador, estadísticas y logros, atajos de teclado. */
(function () {
  "use strict";
  var CP = window.CP, S = window.SITE, root = document.documentElement;
  if (!CP || !S) return;
  var $ = CP.$, $$ = CP.$$, esc = CP.esc, icon = CP.icon;
  var drawer = $("#drawer"), menuBtn = $("#menu-btn");
  if (!drawer || !menuBtn) return;
  function get(k) { return CP.store.get(k); }
  function set(k, v) { CP.store.set(k, v); }
  function classic() { return root.dataset.tema === "retro"; }

  /* ---------- Datos ---------- */
  var sections = S.sections || [];
  var news = [];
  Object.keys(S.updates || {}).forEach(function (m) {
    (S.updates[m] || []).forEach(function (u) { news.push({ month: m.replace(/-/g, " "), u: u }); });
  });
  var projects = S.projects || [];

  /* ---------- Saltar a una sección (cierra el panel primero) ---------- */
  CP.jump = function (id) {
    var go = function () {
      var el = document.getElementById(id);
      if (!el) return;
      el.scrollIntoView({ behavior: CP.reduceMotion ? "auto" : "smooth", block: "start" });
    };
    if (document.body.classList.contains("drawer-open")) { closePanel(); setTimeout(go, 380); } else go();
  };
  function openPanel(tab) {
    if (!document.body.classList.contains("drawer-open")) menuBtn.click();
    if (tab) showTab(tab);
  }
  function closePanel() {
    if (document.body.classList.contains("drawer-open")) $("#drawer-close").click();
  }
  CP.panel = { open: openPanel, close: closePanel };

  /* ==========================================================
     Logros
     ========================================================== */
  var ACH = [
    { id: "pet1", ic: "favorite", t: "Primera caricia", d: "Acaricia a la mascota" },
    { id: "pet50", ic: "pets", t: "Cariñoso", d: "Llega a 50 caricias" },
    { id: "pet200", ic: "stars", t: "Dueño de gato", d: "Llega a 200 caricias" },
    { id: "sleep", ic: "nightlight", t: "Dulces sueños", d: "Deja tranquila a la mascota hasta que se duerma" },
    { id: "palette", ic: "palette", t: "Pintor", d: "Cambia el tema de la página" },
    { id: "explorer", ic: "hub", t: "Explorador", d: "Visita todas las secciones" },
    { id: "classic", ic: "history_edu", t: "Viajero en el tiempo", d: "Descubre el tema clásico" },
    { id: "owl", ic: "dark_mode", t: "Búho nocturno", d: "Visita la página de madrugada" },
    { id: "search", ic: "search", t: "Curioso", d: "Usa el buscador" },
    { id: "achis", ic: "pets", t: "Salud", d: "Haz estornudar a la mascota con un doble toque" },
    { id: "lanzador", ic: "rocket_launch", t: "Lanzamiento", d: "Lanza a la mascota por los aires" },
    { id: "fiel", ic: "favorite", t: "Visitante fiel", d: "Vuelve a la página en 3 días distintos" },
    { id: "run100", ic: "sports_score", t: "Gatito corredor", d: "100 puntos en Gato Runner (tecla G)" },
    { id: "run300", ic: "bolt", t: "Gato veloz", d: "300 puntos en Gato Runner" },
    { id: "run600", ic: "emoji_events", t: "Leyenda felina", d: "600 puntos en Gato Runner" }
  ];
  var got = [];
  try { got = JSON.parse(get("cp-ach") || "[]"); } catch (e) { got = []; }
  function renderAch() {
    var box = $("#pn-ach"); if (!box) return;
    box.innerHTML = ACH.map(function (a) {
      var on = got.indexOf(a.id) >= 0;
      return '<li class="' + (on ? "got" : "") + '"><span class="ic">' + icon(on ? a.ic : "star") + "</span><span><b>" + esc(a.t) + "</b><small>" + esc(a.d) + "</small></span></li>";
    }).join("");
    var n = $("#pn-ach-n"); if (n) n.textContent = got.length + " de " + ACH.length + " desbloqueados";
  }
  CP.ach = {
    unlock: function (id) {
      if (got.indexOf(id) >= 0) return;
      var a = ACH.filter(function (x) { return x.id === id; })[0];
      if (!a) return;
      got.push(id); set("cp-ach", JSON.stringify(got));
      CP.toast("Logro desbloqueado: " + a.t, 3800);
      renderAch();
    },
    check: function () {
      var n = parseInt(get("cp-pet-count"), 10) || 0;
      if (n >= 1) CP.ach.unlock("pet1");
      if (n >= 50) CP.ach.unlock("pet50");
      if (n >= 200) CP.ach.unlock("pet200");
    },
    score: function (n) { if (n >= 100) CP.ach.unlock("run100"); if (n >= 300) CP.ach.unlock("run300"); if (n >= 600) CP.ach.unlock("run600"); },
    has: function (id) { return got.indexOf(id) >= 0; }
  };
  CP.ach.check();
  try {
    var dias = JSON.parse(get("cp-dias") || "[]"), hoyS = new Date().toISOString().slice(0, 10);
    if (dias.indexOf(hoyS) < 0) { dias.push(hoyS); set("cp-dias", JSON.stringify(dias.slice(-10))); }
    if (dias.length >= 3) setTimeout(function () { CP.ach.unlock("fiel"); }, 4000);
  } catch (e) { /* sin almacenamiento */ }
  var hr = new Date().getHours();
  if (hr >= 0 && hr < 5) setTimeout(function () { CP.ach.unlock("owl"); }, 2500);
  if (classic()) CP.ach.unlock("classic");
  new MutationObserver(function () { if (classic()) CP.ach.unlock("classic"); }).observe(root, { attributes: true, attributeFilter: ["data-tema"] });

  /* Secciones visitadas */
  var visited = [];
  try { visited = JSON.parse(get("cp-visited") || "[]"); } catch (e) { visited = []; }
  var allIds = ["inicio"].concat(sections.map(function (s) { return s.id; }));
  if ("IntersectionObserver" in window) {
    var vio = new IntersectionObserver(function (en) {
      var ch = false;
      en.forEach(function (e) { if (e.isIntersecting && visited.indexOf(e.target.id) < 0) { visited.push(e.target.id); ch = true; } });
      if (ch) {
        set("cp-visited", JSON.stringify(visited));
        if (allIds.every(function (i) { return visited.indexOf(i) >= 0; })) CP.ach.unlock("explorer");
      }
    }, { rootMargin: "-40% 0px -40% 0px" });
    allIds.forEach(function (i) { var el = document.getElementById(i); if (el) vio.observe(el); });
  }

  /* ==========================================================
     Perfil
     ========================================================== */
  var st = S.status || {};
  $("#pn-profile").innerHTML =
    '<span class="pn-av"><svg aria-hidden="true"><use href="#cat-mark"/></svg></span>' +
    '<span class="pn-who"><b>' + esc((S.fullName || S.name) + (S.alias ? " · " + S.alias : "")) + "</b>" +
    "<small>" + esc(S.role || "") + "</small>" +
    (st.text ? '<span class="pn-status">' + icon(st.icon || "code") + esc(st.text) + "</span>" : "") + "</span>";

  /* ==========================================================
     Pestañas
     ========================================================== */
  var tabs = $$(".pn-tab"), panes = $$(".pn-pane");
  function showTab(id) {
    tabs.forEach(function (t) {
      var on = t.dataset.tab === id;
      t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1;
    });
    panes.forEach(function (p) { p.hidden = p.id !== "pn-" + id; });
    if (id === "tu") renderStats();
    var b = $(".pn-body"); if (b) b.scrollTop = 0;
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { showTab(t.dataset.tab); });
    t.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      var n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); showTab(n.dataset.tab); e.preventDefault();
    });
  });
  showTab("ajustes");

  /* ==========================================================
     Ajustes
     ========================================================== */
  var FS_NAME = { "0": "normal", "1": "grande", "2": "enorme" };
  function summary() {
    var a = $("#pn-apariencia-s"), r = $("#pn-rend-s");
    if (a) a.textContent = (root.dataset.tema === "retro" ? "Años 20" : "Moderno") + " · " + (root.dataset.theme === "dark" ? "oscuro" : "claro") + " · texto " + (FS_NAME[root.dataset.fs || "0"] || "normal");
    if (r) r.textContent = root.classList.contains("lite") ? "Modo ligero" : root.classList.contains("calm") ? "Animaciones reducidas" : "Efectos completos";
  }

  var calmTog = $("#calm-toggle");
  function setCalm(on) {
    root.classList.toggle("calm", on);
    CP.reduceMotion = on || CP.reduceMotion;
    calmTog.setAttribute("aria-checked", String(on));
    set("cp-calm", on ? "1" : "0");
    summary();
  }
  calmTog.setAttribute("aria-checked", String(root.classList.contains("calm")));
  calmTog.addEventListener("click", function () { setCalm(!root.classList.contains("calm")); });

  /* Modo ligero: menos efectos y menos datos (se activa solo en móviles y conexiones lentas) */
  var liteTog = $("#lite-toggle");
  function setLite(on) {
    root.classList.toggle("lite", on);
    CP.lite = on;
    liteTog.setAttribute("aria-checked", String(on));
    set("cp-lite", on ? "1" : "0");
    summary();
  }
  liteTog.setAttribute("aria-checked", String(root.classList.contains("lite")));
  liteTog.addEventListener("click", function () { setLite(!root.classList.contains("lite")); });

  /* Modo oscuro: el mismo cambio que el botón de arriba, como interruptor */
  var themeTog = $("#theme-toggle"), themeBtn = $("#theme-btn");
  function reflectTheme() { themeTog.setAttribute("aria-checked", String(root.dataset.theme === "dark")); summary(); }
  themeTog.addEventListener("click", function () { themeBtn.click(); });
  new MutationObserver(reflectTheme).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  reflectTheme();

  /* Grupos plegables: solo uno abierto por pestaña, y lo cerrado queda fuera del foco */
  function setAcc(acc, open) {
    acc.classList.toggle("open", open);
    $(".pn-acc-h", acc).setAttribute("aria-expanded", String(open));
    var b = $(".pn-acc-b", acc);
    if (open) b.removeAttribute("inert"); else b.setAttribute("inert", "");
  }
  $$(".pn-acc").forEach(function (a) { setAcc(a, a.classList.contains("open")); });
  $(".pn-body").addEventListener("click", function (e) {
    var h = e.target.closest(".pn-acc-h"); if (!h) return;
    var acc = h.parentNode, open = !acc.classList.contains("open");
    if (open) $$(".pn-acc.open", acc.parentNode).forEach(function (o) { if (o !== acc) setAcc(o, false); });
    setAcc(acc, open);
    if (open) setTimeout(function () { acc.scrollIntoView({ block: "nearest", behavior: CP.reduceMotion ? "auto" : "smooth" }); }, 380);
  });

  function setFs(v) {
    if (v === "0") root.removeAttribute("data-fs"); else root.dataset.fs = v;
    set("cp-fs", v);
    $$("#pn-fs button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.fs === v)); });
    summary();
    if (CP.movePill) setTimeout(CP.movePill, 80);
  }
  $("#pn-fs").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) setFs(b.dataset.fs); });
  setFs(root.dataset.fs || "0");

  /* =========================================================
     Explorar: buscador
     ========================================================== */
  function norm(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  var index = [];
  sections.forEach(function (s) {
    index.push({ t: s.nav || s.title, d: (s.title || "") + " " + (s.lead || ""), ic: s.icon, tag: "Sección", go: function () { CP.jump(s.id); } });
  });
  news.forEach(function (n) { index.push({ t: n.u.title, d: n.u.description, ic: n.u.icon || "campaign", tag: "Novedad · " + n.month, go: function () { CP.jump("novedades"); } }); });
  projects.forEach(function (p) {
    index.push({ t: p.title, d: (p.description || "") + " " + (p.category || ""), ic: p.icon || "apps", tag: "Proyecto", go: function () { closePanel(); setTimeout(function () { if (CP.openProject) CP.openProject(p.id); }, 380); } });
  });
  (S.books || []).forEach(function (b) { index.push({ t: b.title, d: b.subtitle || b.description || "", ic: "auto_stories", tag: "Libro", go: function () { CP.jump("libros"); } }); });
  (S.skills || []).forEach(function (k) { index.push({ t: k, d: "habilidad", ic: "star", tag: "Habilidad", go: function () { if (CP.openBio) CP.openBio(); } }); });
  (S.social || []).forEach(function (r) { if (r.url && r.url !== "#") index.push({ t: r.name, d: (r.note || "") + " red social", ic: r.icon || "link", tag: "Enlace externo", go: function () { window.open(r.url, "_blank", "noopener"); } }); });
  [
    { t: "Cambiar tema claro / oscuro", d: "modo oscuro claro noche día", ic: "dark_mode", tag: "Acción", go: function () { closePanel(); $("#theme-btn").click(); } },
    { t: "Todas las novedades", d: "archivo historial novedades anteriores", ic: "campaign", tag: "Página", go: function () { location.href = "/novedades"; } },
    { t: "Compartir la página", d: "enlace copiar compartir", ic: "share", tag: "Acción", go: function () { doShare(); } },
    { t: "Copiar el enlace", d: "enlace copiar url", ic: "content_copy", tag: "Acción", go: function () { copyText(location.origin + location.pathname, "Enlace copiado"); } }
  ].forEach(function (a) { index.push(a); });
  index.forEach(function (it) { it.nt = norm(it.t); it.nb = norm(it.t + " " + it.d + " " + it.tag); });

  var q = $("#pn-q"), res = $("#pn-results"), box = $("#pn-tabs"), pbody = $(".pn-body"), sel = -1, shown = [];
  function search(text) {
    var toks = norm(text).split(/\s+/).filter(Boolean);
    if (!toks.length) return [];
    return index.map(function (it) {
      var sc = 0;
      for (var i = 0; i < toks.length; i++) {
        if (it.nb.indexOf(toks[i]) < 0) return null;
        sc += it.nt.indexOf(toks[i]) === 0 ? 4 : it.nt.indexOf(toks[i]) > 0 ? 3 : 1;
      }
      return { it: it, sc: sc };
    }).filter(Boolean).sort(function (a, b) { return b.sc - a.sc; }).slice(0, 8).map(function (r) { return r.it; });
  }
  function paintRes() {
    res.innerHTML = shown.length
      ? shown.map(function (it, i) {
        return '<li role="presentation"><button class="pn-res" type="button" role="option" id="pn-r' + i + '" data-i="' + i + '" aria-selected="' + (i === sel) + '"><span class="ic">' + icon(it.ic || "pets") +
          '</span><span class="tx"><b>' + esc(it.t) + "</b><small>" + esc(it.tag) + "</small></span></button></li>";
      }).join("")
      : (q.value.trim() ? '<li class="pn-empty">Nada por aquí… ¿probamos con otra palabra?</li>' : "");
    box.hidden = pbody.hidden = !!q.value.trim();
    q.setAttribute("aria-activedescendant", sel >= 0 ? "pn-r" + sel : "");
  }
  q.addEventListener("input", function () { shown = search(q.value); sel = shown.length ? 0 : -1; paintRes(); if (q.value.trim()) CP.ach.unlock("search"); });
  q.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!shown.length) return;
      sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + shown.length) % shown.length; paintRes(); e.preventDefault();
    } else if (e.key === "Enter" && shown[sel]) { shown[sel].go(); e.preventDefault(); }
    else if (e.key === "Escape" && q.value) { q.value = ""; shown = []; paintRes(); e.stopPropagation(); }
  });
  res.addEventListener("click", function (e) { var b = e.target.closest(".pn-res"); if (b && shown[b.dataset.i]) shown[b.dataset.i].go(); });

  /* ==========================================================
     Para ti: historial local, lo último y lo recién actualizado
     ========================================================== */
  var hist = [];
  try { hist = JSON.parse(get("cp-hist") || "[]"); } catch (e) { hist = []; }
  CP.hist = {
    add: function (kind, id, title, ic) {
      hist = hist.filter(function (h) { return !(h.k === kind && h.id === id); });
      hist.unshift({ k: kind, id: id, t: title, ic: ic || "pets", at: Date.now() });
      hist = hist.slice(0, 12); set("cp-hist", JSON.stringify(hist));
      renderHist();
    }
  };
  var KIND = { project: "Proyecto", book: "Libro", section: "Sección" };
  function goHist(h) {
    if (h.k === "section") CP.jump(h.id);
    else if (h.k === "book") CP.jump("libros");
    else { closePanel(); setTimeout(function () { if (CP.openProject) CP.openProject(h.id); }, 380); }
  }
  function renderHist() {
    var box = $("#pn-hist-box"), ul = $("#pn-hist");
    var rows = hist.slice(0, 4);
    box.hidden = !rows.length;
    ul.innerHTML = rows.map(function (h, i) {
      return '<li><button class="pn-item" type="button" data-h="' + i + '"><span class="ic">' + icon(h.ic) + '</span><span class="tx"><b>' + esc(h.t) + "</b><small>" + KIND[h.k] + "</small></span></button></li>";
    }).join("");
  }
  $("#pn-hist").addEventListener("click", function (e) { var b = e.target.closest(".pn-item"); if (b) goHist(hist[+b.dataset.h]); });
  renderHist();
  var oOpen = CP.openProject;
  if (oOpen) CP.openProject = function (id) {
    oOpen(id);
    var p = projects.filter(function (x) { return x.id === id; })[0]; if (p) CP.hist.add("project", id, p.title, p.icon || "apps");
  };
  var oPdf = CP.openPdf;
  if (oPdf) CP.openPdf = function (b) { oPdf(b); if (b && b.title) CP.hist.add("book", b.id || b.title, b.title, "auto_stories"); };

  $("#pn-latest").innerHTML = news.slice(0, 4).map(function (n, i) {
    return '<li><button class="pn-item" type="button" data-i="' + i + '"><span class="ic">' + icon(n.u.icon || "campaign") + '</span><span class="tx"><b>' + esc(n.u.title) + "</b><small>" + esc(n.month) + " · " + esc(n.u.category || "Novedad") + "</small></span></button></li>";
  }).join("") || '<li class="pn-empty">Aún no hay novedades.</li>';
  $("#pn-latest").addEventListener("click", function (e) { if (e.target.closest(".pn-item")) CP.jump("novedades"); });

  /* Recién actualizado: proyectos por fecha de «lastUpdated» («Octubre 2026») */
  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  function when(t) {
    var m = /([a-záéíóú]+)\s+(\d{4})/i.exec(String(t || "")); if (!m) return 0;
    var i = MESES.indexOf(m[1].toLowerCase()); return i < 0 ? 0 : +m[2] * 12 + i;
  }
  var fresh = projects.filter(function (p) { return when(p.lastUpdated); }).sort(function (a, b) { return when(b.lastUpdated) - when(a.lastUpdated); }).slice(0, 3);
  $("#pn-fresh").innerHTML = fresh.map(function (p, i) {
    return '<li><button class="pn-item" type="button" data-i="' + i + '"><span class="ic">' + icon(p.icon || "apps") + '</span><span class="tx"><b>' + esc(p.title) + "</b><small>" + esc(p.lastUpdated) + " · " + esc(p.status || "") + "</small></span></button></li>";
  }).join("") || '<li class="pn-empty">Nada reciente.</li>';
  $("#pn-fresh").addEventListener("click", function (e) {
    var b = e.target.closest(".pn-item"); if (!b) return;
    var p = fresh[+b.dataset.i]; closePanel(); setTimeout(function () { CP.openProject(p.id); }, 380);
  });

  /* ==========================================================
     Tú: estadísticas y logros
     ========================================================== */
  var globalPets = null;
  function renderStats() {
    var mine = parseInt(get("cp-pet-count"), 10) || 0;
    var rows = [
      [String(mine), "Tus caricias"],
      [globalPets == null ? "…" : globalPets.toLocaleString("es"), "Caricias de todos"],
      [visited.filter(function (v) { return allIds.indexOf(v) >= 0; }).length + "/" + allIds.length, "Secciones visitadas"],
      [got.length + "/" + ACH.length, "Logros"]
    ];
    $("#pn-stats").innerHTML = rows.map(function (r) { return "<li><b>" + r[0] + "</b><span>" + r[1] + "</span></li>"; }).join("");
    renderAch();
  }
  fetch("/api/pet").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (d && d.ok && typeof d.total === "number") { globalPets = d.total; if (!$("#pn-tu").hidden) renderStats(); }
  }).catch(function () {});
  renderAch();

  /* ==========================================================
     Más: compartir, copiar el enlace, redes
     ========================================================== */

  function doShare() {
    var data = { title: S.name || "Zoren's Place", text: "Mira Zoren's Place, el rincón de " + (S.alias || "Zoren"), url: location.origin + location.pathname };
    if (navigator.share) { navigator.share(data).catch(function () {}); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(data.url).then(function () { CP.toast("Enlace copiado"); }, function () { CP.toast(data.url); });
    else CP.toast(data.url);
  }
  $("#pn-share").addEventListener("click", doShare);

  /* Copiar el enlace y seguir las novedades por RSS */
  function copyText(t, ok) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { CP.toast(ok); }, function () { CP.toast(t); });
    else CP.toast(t);
  }
  $("#pn-copy").addEventListener("click", function () { copyText(location.origin + location.pathname, "Enlace copiado"); });
  $("#pn-news").addEventListener("click", function () {
    copyText(location.origin + "/novedades.xml", "Enlace RSS copiado: pégalo en tu lector de noticias");
  });

  $("#pn-social").innerHTML = (S.social || []).filter(function (s) { return s.url && s.url !== "#"; }).map(function (s) {
    return '<a class="icon-btn tonal rip" href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(s.name) + '" title="' + esc(s.name) + '">' + icon(s.icon || "link") + "</a>";
  }).join("");

  /* Cerrar el panel al tocar un enlace interno */
  drawer.addEventListener("click", function (e) { if (e.target.closest("[data-pn-close]")) closePanel(); });

  /* ==========================================================
     Atajos de teclado
     ========================================================== */
  var entries = [{ id: "inicio" }].concat(sections.map(function (s) { return { id: s.id }; }));
  function typing(t) { return t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable); }
  function curIdx() { var a = $(".dock-item[aria-current=true]"); var id = a ? a.dataset.id : "inicio"; for (var i = 0; i < entries.length; i++) if (entries[i].id === id) return i; return 0; }
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
    if (document.querySelector("dialog[open]")) return;
    var k = e.key;
    if (k === "/") { e.preventDefault(); openPanel(); setTimeout(function () { q.focus(); q.select(); }, 120); }
    else if (k === "m" || k === "M") { document.body.classList.contains("drawer-open") ? closePanel() : openPanel(); }
    else if (k === "t" || k === "T") { $("#theme-btn").click(); }
    else if (/^[1-9]$/.test(k) && !document.body.classList.contains("drawer-open")) { var en = entries[+k - 1]; if (en) CP.jump(en.id); }
    else if ((k === "j" || k === "k") && !document.body.classList.contains("drawer-open")) {
      var n = entries[Math.max(0, Math.min(entries.length - 1, curIdx() + (k === "j" ? 1 : -1)))]; CP.jump(n.id);
    }
  });
})();
