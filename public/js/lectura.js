/* Modo lectura: texto más grande y columna angosta. Se recuerda en este navegador. */
(function () {
  "use strict";
  var top = document.querySelector(".top"), root = document.documentElement, n = 0, on = false;
  if (!top) return;
  try { on = localStorage.getItem("cp-lectura") === "1"; n = Number(localStorage.getItem("cp-lectura-n")) || 0; } catch (e) { /* sin almacenamiento */ }
  var box = document.createElement("div"); box.className = "lect";
  function boton(txt, label) { var b = document.createElement("button"); b.type = "button"; b.className = "lect-b"; b.textContent = txt; b.setAttribute("aria-label", label); return b; }
  var main = boton("Modo lectura", "Modo lectura: activar o desactivar"), menos = boton("A−", "A−: letra más pequeña"), mas = boton("A+", "A+: letra más grande");
  function pinta() {
    n = Math.max(-1, Math.min(3, n));
    root.classList.toggle("lectura", on); root.style.setProperty("--lect-n", String(n));
    main.setAttribute("aria-pressed", String(on)); menos.hidden = mas.hidden = !on;
    try { localStorage.setItem("cp-lectura", on ? "1" : "0"); localStorage.setItem("cp-lectura-n", String(n)); } catch (e) { /* nada */ }
  }
  main.onclick = function () { on = !on; pinta(); };
  menos.onclick = function () { n--; pinta(); }; mas.onclick = function () { n++; pinta(); };
  box.append(main, menos, mas); top.appendChild(box); pinta();
})();
