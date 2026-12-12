/* Menú de versiones de la página, dentro de Avances (SITE.ruta.versions). */
(function () {
  "use strict";
  var CP = window.CP, S = window.SITE; if (!CP || !S) return;
  var esc = CP.esc, icon = CP.icon;
  /* Menu desplegable de versiones: se coloca arriba de «Avances» */
  CP.versionsPop = function (body) {
    var R = S.ruta || {};
    var vers = R.versions || [];
    if (vers.length) {
      body.insertAdjacentHTML("afterbegin",
        '<div class="pop-wrap reveal" id="ver-wrap"><button class="btn btn-tonal rip pop-btn" type="button" aria-expanded="false" aria-controls="ver-pop">' + icon("schedule") +
        '<span>Versiones de la página</span>' + icon("expand_more", "pop-chev") + "</button>" +
        '<div class="pop" id="ver-pop" hidden><ol class="ver-list">' + vers.map(function (v) {
          return '<li class="' + (v.now ? "is-now" : "") + '"><span class="rt-vbadge">' + esc(v.v) + "</span><div><b>" + esc(v.name) + (v.now ? ' <em>actual</em>' : "") + "</b><small>" +
            esc(v.when || "") + " · " + esc((v.items && v.items[0] && v.items[0][1]) || "") + "</small></div></li>";
        }).join("") + "</ol></div></div>");
      var wrap = body.querySelector("#ver-wrap"), btn = wrap.querySelector(".pop-btn"), pop = wrap.querySelector(".pop");
      var tm = 0;
      function set(open) {
        clearTimeout(tm); btn.setAttribute("aria-expanded", String(open));
        if (open) { pop.hidden = false; requestAnimationFrame(function () { pop.classList.add("on"); }); }
        else { pop.classList.remove("on"); tm = setTimeout(function () { pop.hidden = true; }, CP.reduceMotion ? 0 : 220); }
      }
      var hov = window.matchMedia("(hover: hover)").matches;
      /* Con ratón, pasar por encima ya lo abre: el clic no debe cerrarlo justo después */
      btn.addEventListener("click", function () { set(hov ? true : btn.getAttribute("aria-expanded") !== "true"); });
      if (hov) {
        wrap.addEventListener("mouseenter", function () { set(true); });
        wrap.addEventListener("mouseleave", function () { set(false); });
      }
      document.addEventListener("click", function (e) { if (!wrap.contains(e.target)) set(false); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
    }
  };
})();
