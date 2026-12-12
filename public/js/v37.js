/* Extras pequeños: interruptor de tema accesible, correo de contacto opcional, Ctrl+K para buscar y brillo en tarjetas. */
(function () {
  "use strict";
  var CP = window.CP, S = window.SITE || {}, root = document.documentElement;
  if (!CP) return;
  var $ = CP.$, $$ = CP.$$;

  /* ---------- Interruptor de tema ---------- */
  var tp = $("#theme-btn");
  function syncTheme() {
    if (!tp) return;
    var dark = root.dataset.theme === "dark";
    tp.setAttribute("aria-checked", String(dark));
    tp.setAttribute("aria-label", dark ? "Tema oscuro activado" : "Tema claro activado");
  }
  syncTheme();

  new MutationObserver(syncTheme).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  /* ---------- Correo para mensajes importantes ---------- */
  function mailCard() {
    var c = S.contact || {}, grid = $(".mail-grid");
    if (!grid || !c.email || $(".mail-alt")) return;
    var d = document.createElement("div");
    d.className = "card mail-alt reveal";
    var href = "mailto:" + encodeURIComponent(c.email).replace(/%40/g, "@") + (c.subject ? "?subject=" + encodeURIComponent(c.subject) : "");
    d.innerHTML = '<p><b>¿Algo importante o privado?</b>Para eso es mejor el correo: te respondo por ahí.</p>' +
      '<a class="btn btn-tonal rip" href="' + href + '">' + CP.icon("mail") + "Escribir por correo</a>";
    grid.parentNode.insertBefore(d, grid.nextSibling);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mailCard); else mailCard();

  /* ---------- Ctrl+K: buscar en el sitio ---------- */
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) {
      e.preventDefault();
      if (CP.panel) CP.panel.open();
      setTimeout(function () { var q = $("#pn-q"); if (q) q.focus(); }, 380);
    }
  });

})();
