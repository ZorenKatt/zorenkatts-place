/* Núcleo: utilidades (CP), tema claro/oscuro, menú lateral, navegación, ripple, aparición al hacer scroll, FAB y avisos. */
(function () {
  "use strict";

  var CP = (window.CP = {});
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  CP.$ = $;
  CP.$$ = $$;
  var root0 = document.documentElement;
  CP.reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches || root0.classList.contains("calm");
  CP.lite = root0.classList.contains("lite");   // móviles y equipos modestos: menos efectos (se cambia en Ajustes)

  /* Carga bajo demanda de hojas de estilo y scripts (la versión clásica) */
  var loaded = {};
  CP.css = function (name) {
    if (loaded["css" + name]) return loaded["css" + name];
    if (document.querySelector('link[data-css="' + name + '"]')) return (loaded["css" + name] = Promise.resolve());
    return (loaded["css" + name] = new Promise(function (ok) {
      var l = document.createElement("link");
      l.rel = "stylesheet"; l.href = "css/" + name + ".css"; l.setAttribute("data-css", name);
      l.onload = l.onerror = function () { ok(); };
      document.head.appendChild(l);
    }));
  };
  CP.js = function (src) {
    if (loaded[src]) return loaded[src];
    return (loaded[src] = new Promise(function (ok, no) {
      var s = document.createElement("script");
      s.src = src; s.onload = function () { ok(); }; s.onerror = function () { delete loaded[src]; no(); };
      document.body.appendChild(s);
    }));
  };

  /* Almacenamiento seguro (puede fallar en modo privado) */
  CP.store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  CP.esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  CP.icon = function (name, cls) {
    return '<svg class="icon ' + (cls || "") + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  };

  /* ---------- Snackbar ---------- */
  var snack = $("#snackbar"), snackTimer;
  CP.toast = function (msg, ms) {
    snack.textContent = msg;
    snack.classList.add("show");
    clearTimeout(snackTimer);
    snackTimer = setTimeout(function () { snack.classList.remove("show"); }, ms || 3200);
  };

  /* ---------- Tema claro / oscuro (con transición circular) ---------- */
  var root = document.documentElement;
  var themeBtn = $("#theme-btn");
  var metaTheme = $('meta[name="theme-color"]');
  function paintMeta() {
    var dark = root.dataset.theme === "dark", tema = root.dataset.tema, surf = "";
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    try { surf = getComputedStyle(root).getPropertyValue("--surface").trim(); } catch (e) {}
    if (metaTheme) metaTheme.setAttribute("content", surf || (dark ? "#19120d" : "#fff8f5"));
  }
  paintMeta();
  CP.paintMeta = paintMeta;

  /* Cambio con revelado circular desde un elemento (tema y versión) */
  /* Cortinillas de cambio (solo transform/mask; ~1 s). El tipo depende del estilo:
     circulos de colores que crecen desde el boton (moderno), iris que se cierra (retro) y telon (al pasar de uno a otro). */
  var wiping = false;
  function paw() { return '<svg class="wipe-paw" viewBox="0 0 48 48" aria-hidden="true"><use href="#cat-mark"/></svg>'; }
  CP.transition = function (apply, originEl, kind) {
    if (wiping || CP.reduceMotion || !document.body.animate) { apply(); return; }
    kind = kind || (root.dataset.tema === "retro" && CSS.supports("mask-image", "radial-gradient(circle,#000,transparent)") ? "iris" : root.dataset.tema === "retro" ? "curtain" : "blob");
    var ox = innerWidth / 2, oy = innerHeight / 2, rr = Math.hypot(innerWidth, innerHeight);
    if (originEl && originEl.getBoundingClientRect) { var rc = originEl.getBoundingClientRect(); ox = rc.left + rc.width / 2; oy = rc.top + rc.height / 2; rr = Math.hypot(Math.max(ox, innerWidth - ox), Math.max(oy, innerHeight - oy)); }
    wiping = true;
    var el = document.createElement("div"), h = "", i, ins = [], outs = [], T = 330;
    el.className = "wipe wipe-" + kind; el.setAttribute("aria-hidden", "true");
    if (kind === "blob") { for (i = 0; i < 3; i++) h += '<i style="left:' + (ox - rr) + 'px;top:' + (oy - rr) + 'px;width:' + rr * 2 + 'px;height:' + rr * 2 + 'px"></i>'; h += paw(); }
    else if (kind === "curtain") h = '<i class="l"></i><i class="r"></i>' + paw();
    else h = paw();
    el.innerHTML = h;
    document.body.appendChild(el);
    var kids = el.querySelectorAll("i"), pawEl = el.querySelector(".wipe-paw");
    function go(frames, opts, target) { var a = (target || el).animate(frames, opts); ins.push(a.finished || Promise.resolve()); return a; }
    var covered;
    if (kind === "blob") {
      kids.forEach(function (k, n) { go([{ transform: "scale(0)" }, { transform: "scale(1)" }], { duration: 420, delay: n * 110, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" }, k); });
      covered = 420 + 220;
    } else if (kind === "curtain") {
      go([{ transform: "translateX(-100%)" }, { transform: "translateX(0)" }], { duration: 460, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" }, kids[0]);
      go([{ transform: "translateX(100%)" }, { transform: "translateX(0)" }], { duration: 460, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" }, kids[1]);
      covered = 460;
    } else {
      go([{ "--iris": "150vmax" }, { "--iris": "0vmax" }], { duration: 470, easing: "cubic-bezier(.6,0,.4,1)", fill: "forwards" });
      covered = 470;
    }
    if (pawEl) pawEl.animate([{ transform: "translate(-50%,-50%) scale(0) rotate(-30deg)" }, { transform: "translate(-50%,-50%) scale(1) rotate(0)" }], { duration: 380, delay: covered - 260, easing: "cubic-bezier(.34,1.7,.5,1)", fill: "both" });
    setTimeout(function () {
      try { apply(); } catch (e) {}
      setTimeout(function () {
        var D = 0;
        if (kind === "blob") {
          kids.forEach(function (k, n) { k.animate([{ transform: "scale(1)" }, { transform: "scale(0)" }], { duration: 420, delay: (2 - n) * 90, easing: "cubic-bezier(.6,0,.4,1)", fill: "forwards" }); });
          D = 420 + 180;
        } else if (kind === "curtain") {
          kids[0].animate([{ transform: "translateX(0)" }, { transform: "translateX(-100%)" }], { duration: 520, easing: "cubic-bezier(.6,0,.4,1)", fill: "forwards" });
          kids[1].animate([{ transform: "translateX(0)" }, { transform: "translateX(100%)" }], { duration: 520, easing: "cubic-bezier(.6,0,.4,1)", fill: "forwards" });
          D = 520;
        } else {
          el.animate([{ "--iris": "0vmax" }, { "--iris": "150vmax" }], { duration: 520, easing: "cubic-bezier(.6,0,.4,1)", fill: "forwards" });
          D = 520;
        }
        if (pawEl) pawEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" });
        setTimeout(function () { el.remove(); wiping = false; }, D + 40);
      }, 140);
    }, covered + 20);
  };

  themeBtn.addEventListener("click", function () {
    var next = root.dataset.theme === "dark" ? "light" : "dark";
    CP.transition(function () {
      root.dataset.theme = next;
      CP.store.set("cp-theme", next);
      paintMeta();
    }, themeBtn);
  });

  /* ---------- Menú lateral ---------- */
  var drawer = $("#drawer"), menuBtn = $("#menu-btn");
  function setDrawer(open) {
    document.body.classList.toggle("drawer-open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    if (open) { drawer.removeAttribute("inert"); setTimeout(function () { var a = $("#drawer-close"); if (a) a.focus(); }, 60); }
    else { drawer.setAttribute("inert", ""); }
  }
  menuBtn.addEventListener("click", function () { setDrawer(true); });
  $("#drawer-close").addEventListener("click", function () { setDrawer(false); menuBtn.focus(); });
  $("#scrim").addEventListener("click", function () { setDrawer(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && document.body.classList.contains("drawer-open")) { setDrawer(false); menuBtn.focus(); }
  });
  window.addEventListener("resize", function () {
    if (innerWidth >= 1040 && document.body.classList.contains("drawer-open")) setDrawer(false);
  });

  /* ---------- Navegación: sección activa + indicador deslizante ----------
     Los enlaces los crea boot.js a partir de SITE.sections; después llama a CP.initNav(). */
  CP.initNav = function () {
    var navLinks = $$("#nav a");
    var drawerLinks = $$("#drawer a[data-nav]");
    var pill = $("#nav-pill");
    var sections = navLinks.map(function (a) { return $(a.getAttribute("href")); });

    drawerLinks.forEach(function (a) { a.addEventListener("click", function () { setDrawer(false); }); });

    function movePill() {
      var active = navLinks.filter(function (a) { return a.getAttribute("aria-current") === "true"; })[0];
      if (!active || !pill) { if (pill) pill.style.opacity = 0; return; }
      pill.style.opacity = 1;
      pill.style.width = active.offsetWidth + "px";
      pill.style.transform = "translateX(" + active.offsetLeft + "px)";
    }
    function setCurrent(id) {
      [navLinks, drawerLinks].forEach(function (list) {
        list.forEach(function (a) {
          if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        });
      });
      movePill();
    }
    if ("IntersectionObserver" in window) {
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) setCurrent(en.target.id); });
      }, { rootMargin: "-45% 0px -50% 0px" });
      sections.forEach(function (s) { if (s) spy.observe(s); });
    }
    setCurrent("inicio");
    window.addEventListener("resize", movePill);
    CP.movePill = movePill;
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(movePill);
  };

  /* ---------- Scroll: barra superior, progreso y FAB ---------- */
  var appbar = $("#appbar"), prog = $("#progress"), fab = $("#fab"), ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY || 0;
    appbar.classList.toggle("scrolled", y > 8);
    fab.classList.toggle("show", y > 600);
    var max = document.documentElement.scrollHeight - innerHeight;
    prog.style.setProperty("--p", max > 0 ? Math.min(y / max, 1).toFixed(4) : 0);
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();
  fab.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: CP.reduceMotion ? "auto" : "smooth" }); });

  /* ---------- Ripple (onda al tocar) ---------- */
  document.addEventListener("pointerdown", function (e) {
    var host = e.target.closest && e.target.closest(".rip");
    if (!host || host.disabled) return;
    var r = host.getBoundingClientRect();
    var size = Math.max(r.width, r.height) * 2.2;
    var span = document.createElement("span");
    span.className = "ripple";
    span.style.width = span.style.height = size + "px";
    span.style.left = (e.clientX - r.left - size / 2) + "px";
    span.style.top = (e.clientY - r.top - size / 2) + "px";
    host.appendChild(span);
    span.addEventListener("animationend", function () { span.remove(); });
  });

  /* ---------- Aparición al hacer scroll ---------- */
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }) : null;
  CP.reveal = function (scope) {
    $$(".reveal:not(.in)", scope).forEach(function (el) {
      if (io) io.observe(el); else el.classList.add("in");
    });
  };
  CP.reveal();

  /* ---------- Diálogos con animación ---------- */
  CP.openDialog = function (dlg) {
    if (dlg.open) return;
    dlg.showModal();
    requestAnimationFrame(function () { requestAnimationFrame(function () { dlg.classList.add("open"); }); });
  };
  CP.closeDialog = function (dlg, after) {
    if (!dlg.open) return;
    dlg.classList.remove("open");
    var done = function () { dlg.close(); if (after) after(); };
    if (CP.reduceMotion) done(); else setTimeout(done, 320);
  };
  $$("dialog").forEach(function (dlg) {
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); CP.closeDialog(dlg); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) CP.closeDialog(dlg); });
  });

  /* ---------- Varios ---------- */
  var y = $("#year");
  if (y) y.textContent = new Date().getFullYear();
})();
