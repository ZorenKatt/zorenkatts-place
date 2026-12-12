/* Estilo de la página: moderno o retro (secreto: código Konami, 5 toques a la mascota o ?retro). */
(function () {
  "use strict";
  var CP = window.CP, root = document.documentElement;
  var FAV = { modern: "assets/favicon.svg", retro: "assets/favicon-retro.svg" };
  var META = { modern: null, retro: { light: "#efe3c4", dark: "#17120e" } };
  var unlocked = CP.store.get("cp-unlocked") === "1" || root.dataset.tema === "retro";
  var row = CP.$("#retro-switch"), tog = CP.$("#retro-toggle");

  function cur() { return root.dataset.tema === "retro" ? "retro" : "modern"; }
  function reflect() {
    if (row) row.hidden = !unlocked;
    if (tog) tog.setAttribute("aria-checked", String(cur() === "retro"));
    var ic = document.querySelector('link[rel="icon"]');
    if (ic) ic.setAttribute("href", FAV[cur()]);
    var tm = document.querySelector('meta[name="theme-color"]');
    var m = META[cur()];
    if (tm && m) tm.setAttribute("content", root.dataset.theme === "dark" ? m.dark : m.light);
  }
  function apply(id, origin) {
    if (id === cur()) return;
    (id === "modern" ? Promise.resolve() : CP.css("retro")).then(function () {
      CP.transition(function () {
        root.dataset.tema = id;
        CP.store.set("cp-tema", id);
        CP.paintMeta();
        reflect();
      }, origin, "curtain");
      if (id === "retro" && CP.ach) CP.ach.unlock("classic");
      setTimeout(function () { if (CP.movePill) CP.movePill(); }, 200);
    });
  }
  function unlock(origin) {
    var first = !unlocked;
    unlocked = true;
    CP.store.set("cp-unlocked", "1");
    reflect();
    if (first) {
      apply("retro", origin);
      CP.toast("¡Encontraste el secreto! Estilo años 20 desbloqueado. Puedes alternarlo desde el menú, en Apariencia.", 5200);
    } else {
      apply(cur() === "retro" ? "modern" : "retro", origin);
    }
  }
  CP.tema = { get: cur, set: apply, unlock: unlock, isUnlocked: function () { return unlocked; } };

  reflect();
  if (tog) tog.addEventListener("click", function () { apply(cur() === "retro" ? "modern" : "retro", tog); });
  new MutationObserver(reflect).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  /* Codigo Konami */
  var code = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"], pos = 0;
  document.addEventListener("keydown", function (e) {
    var t = e.target && e.target.tagName;
    if (t === "INPUT" || t === "TEXTAREA") return;
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    pos = k === code[pos] ? pos + 1 : (k === code[0] ? 1 : 0);
    if (pos === code.length) { pos = 0; unlock(CP.$("#theme-btn")); }
  });
  /* 5 toques rapidos a la mascota (pet.js avisa con "cp:pet") */
  var taps = [];
  document.addEventListener("cp:pet", function (e) {
    var now = Date.now();
    taps = taps.filter(function (t) { return now - t < 2500; });
    taps.push(now);
    if (taps.length >= 5) { taps = []; unlock((e.detail && e.detail.el) || CP.$("#theme-btn")); }
  });
})();
