/* Aviso temporal: banner cerrable arriba del sitio. Se edita en el panel (Inicio). Se oculta solo tras la fecha indicada. */
(function () {
  "use strict";
  var S = window.SITE, a = S && S.aviso;
  if (!a || !a.text) return;
  if (a.until && new Date(a.until + "T23:59:59") < new Date()) return;
  var key = "cp-aviso-" + a.text.length + "-" + a.text.charCodeAt(0) + a.text.charCodeAt(a.text.length - 1);
  try { if (localStorage.getItem(key) === "1") return; } catch (e) {}
  var bar = document.createElement("div");
  bar.className = "aviso"; bar.setAttribute("role", "status");
  var t = a.url ? document.createElement("a") : document.createElement("span");
  t.className = "aviso-t"; t.textContent = a.text;
  if (a.url) { t.href = a.url; if (/^https?:/.test(a.url)) { t.target = "_blank"; t.rel = "noopener"; } }
  var x = document.createElement("button");
  x.type = "button"; x.className = "aviso-x"; x.setAttribute("aria-label", "Cerrar aviso"); x.textContent = "×";
  x.addEventListener("click", function () { bar.remove(); document.documentElement.style.setProperty("--aviso-h", "0px"); try { localStorage.setItem(key, "1"); } catch (e) {} });
  bar.appendChild(t); bar.appendChild(x);
  document.body.insertBefore(bar, document.body.firstChild);
})();
