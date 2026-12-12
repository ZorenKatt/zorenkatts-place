/* Menú de bienvenida de la primera visita: tema, modo, animaciones y tamaño de texto. Se guarda en localStorage. */
(function () {
  "use strict";
  var CP = window.CP, root = document.documentElement, dlg = null;
  if (!CP || !document.createElement("dialog").showModal) return;
  var $ = function (s) { return document.querySelector(s); };
  function on(id) { var b = $(id); return !!b && b.getAttribute("aria-checked") === "true"; }
  function flip(id) { var b = $(id); if (b) b.click(); }

  function row(id, label, hint, checked) {
    return '<div class="ob-row"><span class="ob-l">' + label + (hint ? "<small>" + hint + "</small>" : "") + '</span>' +
      '<button class="switch" type="button" role="switch" data-ob="' + id + '" aria-checked="' + checked + '" aria-label="' + label + '"><span class="thumb"></span></button></div>';
  }
  function build() {
    var fs = CP.store.get("cp-fs") || "0";
    return '<div class="dialog-body ob-body"><div class="ob-head"><span class="ob-paw" aria-hidden="true">' + CP.icon("pets") + '</span><h2 id="ob-t">Hazla a tu gusto</h2><p>Elige cómo quieres ver Zoren\'s Place. Todo se puede cambiar después desde el menú.</p></div>' +
      '<div class="ob-rows">' +
      (CP.tema && CP.tema.isUnlocked() ? row("#retro-toggle", "Estilo años 20", "Dibujos animados de 1928", on("#retro-toggle")) : "") +
      row("#theme-toggle", "Modo oscuro", "", on("#theme-toggle")) +
      row("#calm-toggle", "Reducir animaciones", "Más tranquilo y ahorra batería", on("#calm-toggle")) + "</div>" +
      '<h3 class="pn-h">Tamaño del texto</h3><div class="pn-seg ob-fs" role="group" aria-label="Tamaño del texto">' +
      ["Normal", "Grande", "Enorme"].map(function (n, i) { return '<button type="button" data-fs="' + i + '" aria-pressed="' + (String(i) === fs) + '">' + n + "</button>"; }).join("") + "</div>" +
      '<div class="ob-act"><button class="btn btn-filled" type="button" data-ob-done>Listo</button></div></div>';
  }
  var obs = null;
  var lockTo = 0;
  function sync() { if (!dlg) return; dlg.querySelectorAll("[data-ob]").forEach(function (x) { if (x.dataset.ob === "#theme-toggle" && Date.now() < lockTo) return; x.setAttribute("aria-checked", String(on(x.dataset.ob))); }); }
  function close() { if (obs) { obs.disconnect(); obs = null; } CP.store.set("cp-onboard", "1"); CP.closeDialog(dlg, function () { dlg.remove(); dlg = null; }); }
  function open() {
    if (dlg) return;
    dlg = document.createElement("dialog"); dlg.className = "dialog ob-dialog"; dlg.setAttribute("aria-labelledby", "ob-t");
    dlg.innerHTML = build();
    document.body.appendChild(dlg);
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
    dlg.addEventListener("click", function (e) {
      if (e.target === dlg || e.target.closest("[data-ob-done]")) return close();
      var s = e.target.closest("[data-ob]"), f = e.target.closest("[data-fs]");
      if (s) {
        flip(s.dataset.ob);
        /* El modo oscuro cambia a mitad de la animacion: se refleja al instante y luego se sincroniza */
        if (s.dataset.ob === "#theme-toggle") { s.setAttribute("aria-checked", String(root.dataset.theme !== "dark")); lockTo = Date.now() + 1800; setTimeout(sync, 1850); }
        setTimeout(sync, 30);
      } else if (f) {
        var b = $('#pn-fs [data-fs="' + f.dataset.fs + '"]'); if (b) b.click();
        dlg.querySelectorAll("[data-fs]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === f)); });
      }
    });
    CP.openDialog(dlg);
    obs = new MutationObserver(sync);
    obs.observe(root, { attributes: true, attributeFilter: ["data-theme", "data-tema", "class"] });
    ["#theme-toggle", "#calm-toggle", "#retro-toggle"].forEach(function (id) { var b = $(id); if (b) obs.observe(b, { attributes: true, attributeFilter: ["aria-checked"] }); });
  }
  CP.onboard = { open: open };
  document.addEventListener("click", function (e) { if (e.target.closest("#ob-reopen")) { var d = $("#drawer"); open(); } });

  if (CP.store.get("cp-onboard") !== "1" && !/[?&]noob/.test(location.search)) {
    var go = function () { setTimeout(open, 1200); };
    if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 4000 }); else go();
  }
})();
