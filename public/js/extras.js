/* ==========================================================
   Zoren's Place — Extras pequeños
   - El título de la pestaña te llama cuando te vas
   - Pausa las animaciones de lo que no se ve (rendimiento)
   - Analítica de Cloudflare (opcional), limpieza de la app instalable antigua y aviso de novedades nuevas
   ========================================================== */
(function () {
  "use strict";
  var CP = window.CP;
  if (!CP) return;

  /* ---------- Título de la pestaña ---------- */
  var original = document.title, away = "¡Vuelve pronto! · Zoren's Place";
  document.addEventListener("visibilitychange", function () {
    document.title = document.hidden ? away : (CP && CP.pageTitle) || original;
  });

  /* ---------- Animaciones solo donde se ven ---------- */
  if ("IntersectionObserver" in window) {
    var offIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle("is-off", !en.isIntersecting); });
    }, { rootMargin: "120px 0px" });
    CP.$$("#sections > *, .hero, .footer").forEach(function (n) { offIO.observe(n); });
  }

  /* ---------- Analítica de Cloudflare (opcional) ----------
     Pon tu token en SITE.analyticsToken (data/content.js). También puedes activarla
     con un clic en el panel de Cloudflare Pages y dejar esto vacío. */
  var token = window.SITE && window.SITE.analyticsToken;
  if (token) {
    var sc = document.createElement("script");
    sc.defer = true;
    sc.src = "https://static.cloudflareinsights.com/beacon.min.js";
    sc.setAttribute("data-cf-beacon", JSON.stringify({ token: token }));
    document.head.appendChild(sc);
  }

  /* ---------- Limpieza de la app instalable antigua ---------- */
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { r.unregister(); }); }).catch(function () {});
  }
  if (window.caches) caches.keys().then(function (ks) { ks.forEach(function (k) { if (/^cp-v/.test(k)) caches.delete(k); }); }).catch(function () {});

  /* ---------- Punto de "novedad nueva" ----------
     Compara la fecha de la novedad más reciente con la última que viste (guardada en este navegador). */
  (function () {
    var S = window.SITE || {}, U = S.updates || {}, latest = "";
    Object.keys(U).forEach(function (k) { (U[k] || []).forEach(function (x) { if (x.date && x.date > latest) latest = x.date; }); });
    if (!latest) return;
    var seen = ""; try { seen = localStorage.getItem("cp-nov-seen") || ""; } catch (e) {}
    function mark() { try { localStorage.setItem("cp-nov-seen", latest); } catch (e) {} document.querySelectorAll(".has-new").forEach(function (n) { n.classList.remove("has-new"); }); }
    if (/\/novedades\/?$/.test(location.pathname)) { mark(); return; }
    if (latest <= seen) return;
    window.addEventListener("load", function () {
      document.querySelectorAll('a[href="#novedades"], #pn-news').forEach(function (n) { n.classList.add("has-new"); });
      var sec = document.getElementById("novedades");
      if (sec && "IntersectionObserver" in window) {
        var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { mark(); io.disconnect(); } }, { threshold: 0.5 });
        io.observe(sec);
      }
    });
  })();
})();
