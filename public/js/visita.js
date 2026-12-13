/* Cuenta la visita de forma anónima (sin cookies). No se envía con "No rastrear" ni desde el navegador del panel. */
(function () {
  "use strict";
  try {
    if (navigator.doNotTrack === "1" || window.doNotTrack === "1" || localStorage.getItem("cp-yo") || !navigator.sendBeacon) return;
    var r = location.pathname, k = "cp-v" + r;
    if (sessionStorage.getItem(k)) return;
    sessionStorage.setItem(k, "1");
    navigator.sendBeacon("/api/visita", new Blob([JSON.stringify({ r: r })], { type: "application/json" }));
  } catch (e) { /* sin almacenamiento: no se cuenta */ }
})();
