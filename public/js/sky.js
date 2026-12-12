/* Cielo día/noche (capa #sky). Los estilos están en css/sky.css. */
(function () {
  "use strict";
  var root = document.documentElement;
  if (document.getElementById("sky")) return;
  var small = window.matchMedia("(max-width: 700px)").matches || root.classList.contains("lite");

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function shadows(n, tint) {
    var out = [], cols = tint || ["#ffffff", "#fff4d6", "#dbe6ff", "#ffe0f0"];
    for (var i = 0; i < n; i++) out.push(rnd(0, 100).toFixed(1) + "vw " + rnd(0, 78).toFixed(1) + "vh 0 0 " + cols[(Math.random() * cols.length) | 0]);
    return out.join(",");
  }

  var sky = document.createElement("div");
  sky.id = "sky"; sky.setAttribute("aria-hidden", "true");

  /* Nubes y aves: se dibujan con SVG como imagen de fondo (ver css/sky.css) */
  function clouds(n, base) {
    var spec = [[9, 0.95, 170, 0.9], [24, 0.7, 210, 0.7], [5, 1.1, 250, 0.6], [34, 0.8, 190, 0.7], [16, 0.6, 230, 0.55]], out = "";
    for (var i = 0; i < n; i++) { var c = spec[(i + base) % spec.length]; out += '<i class="sk-cloud c' + (i + 1) + '" style="--y:' + c[0] + 'vh;--s:' + c[1] + ';--d:' + c[2] + 's;--dl:-' + ((i * 53 + base * 31) % c[2]) + 's;--x:' + ((i * 29 + base * 13) % 90) + 'vw"></i>'; }
    return out;
  }
  function birds(n) {
    var out = "";
    for (var i = 0; i < n; i++) out += '<i class="sk-bird" style="--y:' + (10 + i * 9 + (i % 2) * 6) + 'vh;--d:' + (46 + i * 17) + 's;--dl:-' + (i * 19 + 7) + 's;--s:' + (0.8 + (i % 3) * 0.25) + '"><b></b></i>';
    return out;
  }
  var HILLS = '<i class="sk-hills"><b class="h1"></b><b class="h2"></b></i>';

  sky.innerHTML =
    '<div class="sk-d"><i class="g"></i>' +
      '<i class="sk-sun"><b class="rays"></b><b class="disc"></b></i>' +
      clouds(small ? 3 : 5, 0) + birds(small ? 2 : 3) + HILLS +
    '</div>' +
    '<div class="sk-n"><i class="g"></i>' +
      '<i class="sk-stars s1"></i><i class="sk-stars s2"></i><i class="sk-stars s3"></i>' +
      '<i class="sk-moon"><b class="disc"></b></i>' +
      clouds(small ? 2 : 3, 2) + birds(1) + HILLS +
    '</div>' +
    /* Capa de pelicula antigua (solo se muestra en el estilo retro) */
    '<div class="sk-x sk-film"><i class="grain"></i><i class="vig"></i><i class="scr"></i></div>';
  document.body.insertBefore(sky, document.body.firstChild);

  var n1 = small ? 38 : 90, n2 = small ? 10 : 26, n3 = small ? 0 : 40;
  sky.querySelector(".s1").style.boxShadow = shadows(n1);
  sky.querySelector(".s2").style.boxShadow = shadows(n2, ["#ffffff", "#fff0c8", "#cfe0ff"]);
  if (n3) sky.querySelector(".s3").style.boxShadow = shadows(n3);

  /* Se pausa en pestañas ocultas (ahorra batería) */
  document.addEventListener("visibilitychange", function () { sky.classList.toggle("sk-pause", document.hidden); });

})();
