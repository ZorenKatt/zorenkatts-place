/* Inicio: tarjeta Hoy (reloj, fecha y calendario de data/calendar.js) y fila Explora con atajos a cada sección. */
(function () {
  "use strict";
  var CP = window.CP, S = window.SITE;
  if (!CP || !S) return;
  var $ = CP.$, esc = CP.esc, icon = CP.icon, root = document.documentElement;
  var hero = $("#inicio");
  if (!hero) return;
  var C = window.CALENDAR || {};

  var heroVisible = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) {
      heroVisible = en[0].isIntersecting;
      hero.classList.toggle("off", !heroVisible);   // fuera de la vista se pausan sus animaciones
    }).observe(hero);
  }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }

  /* ---------- Datos ---------- */
  var news = [], ud = S.updates || {};
  Object.keys(ud).forEach(function (m) { (ud[m] || []).forEach(function (u) { news.push(u); }); });
  var projects = S.projects || [];
  var DAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  var MONS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  var today = C.now ? new Date(C.now) : new Date();
  var t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  var mine = parseInt(store("cp-pet-count"), 10) || 0;

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function icn(n) { return String(n || "event").replace(/^[is]-/, ""); }
  function daysTo(d) { return Math.round((d - t0) / 86400000); }
  var todayEv = C.on ? C.on(t0.getFullYear(), t0.getMonth(), t0.getDate()) : [];

  /* ---------- Tarjeta Hoy ---------- */
  var card = $("#hero-card");
  var h12 = store("cp-h12") === "1", tab = "hoy";
  var yd = Math.floor((t0 - new Date(t0.getFullYear(), 0, 0)) / 86400000), ylen = (new Date(t0.getFullYear(), 11, 31) - new Date(t0.getFullYear(), 0, 0)) / 86400000;
  var rows = [["favorite", "Caricias", '<span class="t-pets">…</span>', "#inicio"], ["apps", "Proyectos", String(projects.length), "#proyectos"], ["campaign", "Novedades", String(news.length), "#novedades"]];
  if ((S.books || []).length) rows.push(["auto_stories", "Libros", String((S.books || []).length), "#libros"]);

  function paneHoy() {
    return '<div class="hc-pane" data-p="hoy">' +
      '<button class="clk-screen" type="button" id="hc-clock" aria-label="Hora local. Toca para cambiar entre 12 y 24 horas" title="Toca para cambiar 12 / 24 h"><span class="clk-t"><span class="t-h">--</span><i class="clk-c">:</i><span class="t-m">--</span><small class="t-ap"></small></span>' +
      '<span class="clk-d t-d"></span></button>' +
      '<div class="hc-year" title="Avance del año"><span>Día ' + yd + " de " + ylen + '</span><i style="--w:' + (yd / ylen * 100).toFixed(1) + '%"></i></div>' +
      (todayEv.length ? '<p class="hc-ev-t">' + icon(icn(todayEv[0].ic)) + "<span>" + esc(todayEv.map(function (e) { return e.name; }).join(" · ")) + "</span></p>" : "") +
      '<ul class="st-list">' + rows.map(function (r) { return '<li><a href="' + r[3] + '">' + icon(r[0]) + "<span>" + r[1] + "</span><b>" + r[2] + "</b></a></li>"; }).join("") + "</ul></div>";
  }
  var vm = t0.getMonth(), vy = t0.getFullYear();
  function paneMes() {
    var first = new Date(vy, vm, 1), start = (first.getDay() + 6) % 7, dim = new Date(vy, vm + 1, 0).getDate(), cells = "";
    for (var i = 0; i < start; i++) cells += "<i></i>";
    var marks = {};
    (C.year ? C.year(vy) : []).forEach(function (e) {
      if (e.date.getMonth() !== vm) return;
      var k = e.date.getDate(); (marks[k] = marks[k] || []).push(e);
    });
    for (var d = 1; d <= dim; d++) {
      var isT = vy === t0.getFullYear() && vm === t0.getMonth() && d === t0.getDate();
      cells += '<button type="button" class="cal-d' + (isT ? " today" : "") + (marks[d] ? " mark" + (marks[d].some(function (e) { return e.kind === "festivo"; }) ? " f" : "") : "") + '" data-d="' + d + '" data-t="' + esc(marks[d] ? marks[d].map(function (e) { return e.name; }).join(" · ") : "") + '"' + (isT ? ' aria-current="date"' : "") + ">" + d + "</button>";
    }
    return '<div class="hc-pane" data-p="mes" hidden><div class="cal-h"><button class="cal-n" type="button" data-n="-1" aria-label="Mes anterior">' + icon("chevron_left") + '</button><b id="cal-title">' + MONS[vm] + " " + vy + '</b><button class="cal-n" type="button" data-n="1" aria-label="Mes siguiente">' + icon("chevron_right") + '</button></div>' +
      '<div class="cal-w"><i>L</i><i>M</i><i>M</i><i>J</i><i>V</i><i>S</i><i>D</i></div><div class="cal-g" id="cal-g">' + cells + '</div><p class="cal-i" id="cal-i">Los días con punto son fechas especiales; el punto grande es festivo en Colombia.</p></div>';
  }
  function panePronto() {
    var list = C.next ? C.next(t0, 5) : [];
    return '<div class="hc-pane" data-p="pronto" hidden><ul class="pr-list">' + (list.map(function (e) {
      var n = daysTo(e.date);
      return '<li><span class="pr-ic">' + icon(icn(e.ic)) + '</span><span class="pr-t"><b>' + esc(e.name) + "</b><small>" + e.date.getDate() + " de " + MONS[e.date.getMonth()] + " · " + (n === 0 ? "Hoy" : n === 1 ? "Mañana" : "En " + n + " días") + (e.kind === "festivo" ? " · festivo" : "") + "</small></span></li>";
    }).join("") || "<li>No hay fechas próximas.</li>") + "</ul></div>";
  }
  function renderCard() {
    if (!card) return;
    card.innerHTML = '<div class="hc-top"><span class="hc-ico">' + icon("schedule") + '</span><span class="hc-meta"><b>Hoy</b><small>En Zoren\'s Place</small></span>' +
      '<div class="hc-tabs" role="tablist" aria-label="Vistas del widget"><button role="tab" type="button" data-tab="hoy" aria-selected="true">Hoy</button><button role="tab" type="button" data-tab="mes" aria-selected="false">Mes</button><button role="tab" type="button" data-tab="pronto" aria-selected="false">Pronto</button></div></div>' +
      '<div class="hc-body">' + paneHoy() + paneMes() + panePronto() + "</div>";
    cache();
    tick(true);
    CP.$$(".st-list b", card).forEach(function (b) { if (/^\d+$/.test(b.textContent)) countUp(b, parseInt(b.textContent, 10)); });
    fetchPets();
  }
  function cache() { tH = CP.$$(".t-h"); tM = CP.$$(".t-m"); tD = CP.$$(".t-d"); tA = CP.$$(".t-ap"); }
  var tH = [], tM = [], tD = [], tA = [], last = "";
  function tick(force) {
    var d = new Date(), hh = d.getHours(), ap = "";
    if (h12) { ap = hh >= 12 ? " pm" : " am"; hh = hh % 12 || 12; }
    var h = pad(hh), m = pad(d.getMinutes()), key = h + m + ap;
    if (!force && key === last) return;
    last = key;
    tH.forEach(function (e) { e.textContent = h; }); tM.forEach(function (e) { e.textContent = m; }); tA.forEach(function (e) { e.textContent = ap; });
    tD.forEach(function (e) { e.textContent = DAYS[d.getDay()] + " " + d.getDate() + " de " + MONS[d.getMonth()]; });
  }
  setInterval(function () { if (heroVisible && !document.hidden) tick(); }, 10000);

  function countUp(el, to, fmt) {
    fmt = fmt || function (n) { return String(n); };
    if (CP.reduceMotion || CP.lite || to < 2) { el.textContent = fmt(to); return; }
    var t1 = performance.now(), dur = 900;
    (function step(t) {
      var p = Math.min(1, (t - t1) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(to * e));
      if (p < 1) requestAnimationFrame(step);
    })(t1);
  }
  function fetchPets() {
    function own() { CP.$$(".t-pets").forEach(function (el) { if (el.textContent === "…") el.textContent = mine; }); }
    fetch("/api/pet").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (d && d.ok && typeof d.total === "number") CP.$$(".t-pets").forEach(function (el) { countUp(el, d.total, function (n) { return n.toLocaleString("es"); }); el.parentNode.title = "Caricias de todos los visitantes"; });
      else own();
    }).catch(own);
  }

  function setTab(t) {
    tab = t;
    CP.$$(".hc-tabs button", card).forEach(function (b) { b.setAttribute("aria-selected", String(b.dataset.tab === t)); });
    CP.$$(".hc-pane", card).forEach(function (p) { p.hidden = p.dataset.p !== t; });
  }
  function redrawMonth() {
    var tmp = document.createElement("div"); tmp.innerHTML = paneMes();
    var old = card.querySelector('.hc-pane[data-p="mes"]'); old.innerHTML = tmp.firstChild.innerHTML;
  }
  if (card) {
    renderCard();
    card.addEventListener("click", function (e) {
      var b;
      if ((b = e.target.closest(".hc-tabs button"))) { setTab(b.dataset.tab); return; }
      if (e.target.closest("#hc-clock")) { h12 = !h12; store("cp-h12", h12 ? "1" : "0"); tick(true); return; }
      if ((b = e.target.closest(".cal-n"))) { vm += parseInt(b.dataset.n, 10); if (vm < 0) { vm = 11; vy--; } else if (vm > 11) { vm = 0; vy++; } redrawMonth(); return; }
      if ((b = e.target.closest(".cal-d"))) {
        var i = $("#cal-i"), day = parseInt(b.dataset.d, 10);
        i.textContent = day + " de " + MONS[vm] + (b.dataset.t ? ": " + b.dataset.t : ": un día tranquilo.");
        CP.$$(".cal-d.sel", card).forEach(function (x) { x.classList.remove("sel"); }); b.classList.add("sel");
      }
    });
  }

  /* ---------- Fila Explora ---------- */
  var strip = $("#hero-strip");
  if (strip) {
    var cnt = function (n, one, many, none) { return n ? n + " " + (n === 1 ? one : many) : none; };
    var info = {
      novedades: cnt(news.length, "novedad", "novedades", "Pronto"),
      avances: cnt((S.feed || []).length, "nota", "notas", "Pronto"),
      proyectos: cnt(projects.length, "proyecto", "proyectos", "Pronto"),
      libros: cnt((S.books || []).length, "libro", "libros", "Pronto"),
      galeria: cnt((S.gallery || []).length, "dibujo", "dibujos", "Pronto"),
      buzon: "Escríbeme"
    };
    var tiles = (S.sections || []).filter(function (s) { return info[s.id]; });
    strip.innerHTML =
      '<div class="strip-head"><h2 class="title-lg">Explora</h2></div><div class="strip-row">' +
      tiles.map(function (s, i) {
        return '<a class="strip-card rip tone-' + (i % 4) + '" data-t="' + ["p", "t", "s"][i % 3] + '" data-v="' + (i % 2 ? "tonal" : "solid") + '" href="#' + esc(s.id) + '">' +
          '<i class="sc-deco" aria-hidden="true"></i><span class="sc-ico">' + icon(s.icon || "pets") + "</span>" +
          '<span class="sc-body"><b>' + esc(s.nav || s.overline) + "</b><small>" + esc(info[s.id]) + "</small></span>" +
          '<span class="sc-go">' + icon("arrow_forward") + "</span></a>";
      }).join("") + "</div>";
  }
})();

/* ---------- Entrada del titulo (letra a letra) y mensajes flotando ---------- */
(function () {
  "use strict";
  var CP = window.CP;
  if (!CP) return;
  var h1 = document.getElementById("h-hero"), n = 0;
  if (h1 && !CP.reduceMotion) {
    h1.querySelectorAll(".w").forEach(function (w) {
      var t = w.textContent; w.textContent = "";
      Array.prototype.forEach.call(t, function (c) { var s = document.createElement("span"); s.className = "ch"; s.style.setProperty("--i", n++); s.textContent = c; w.appendChild(s); });
    });
    h1.classList.add("in");
  }
  var box = document.getElementById("hero-msgs");
  function show(items) {
    if (!box) return;
    items = (items || []).slice(0, 5);
    box.innerHTML = items.map(function (m, i) {
      return '<p class="hm m' + (i % 5) + '" style="--i:' + i + '"><b>' + CP.esc(m.name || "Alguien") + "</b>" + CP.esc(String(m.text || m.message || "").slice(0, 70)) + "</p>";
    }).join("");
  }
  document.addEventListener("cp:msgs", function (e) { show(e.detail); });
  if (CP.msgs) show(CP.msgs);
})();
