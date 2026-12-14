/* Gato Runner: carrera de un gato en pixel art. Se abre con la tecla G o desde el menú de la mascota. */
(function () {
  "use strict";
  var CP = window.CP, root = document.documentElement;
  if (!CP) return;

  var W = 600, H = 170, GY = 142, PX = 2;                 // lienzo, línea del suelo y tamaño del "píxel"
  var TROFEOS = [[100, "Gatito corredor"], [300, "Gato veloz"], [600, "Leyenda felina"]];

  /* ---------- Paletas: siguen los colores de la página (día y noche) ---------- */
  var DIA = [["#f6eeff", "#ffe8d2"], ["#e8e0ff", "#ffe0c2"], ["#ffd9b8", "#ffb98a"], ["#cdb9f6", "#ffc4a3"], ["#6a58b0", "#a68be0"]];
  var NOCHE = [["#1d1740", "#3a2a6e"], ["#151033", "#2b2058"], ["#2e1f58", "#7a4a78"], ["#3a2870", "#c27a6a"]];
  var PASO = 160, TRANS = 70;                             // puntos por etapa y duración del cambio de color

  function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function mix(a, b, t) { var A = hex(a), B = hex(b); return "rgb(" + A.map(function (v, i) { return Math.round(v + (B[i] - v) * t); }).join(",") + ")"; }
  function lum(c) { var m = /\d+/g, v = c.match(m).map(Number); return (0.299 * v[0] + 0.587 * v[1] + 0.114 * v[2]) / 255; }

  /* ---------- Sprites: listas de rectángulos [x, y, ancho, alto, color] en unidades de 2 px ---------- */
  var COL = { o: "#f0994a", s: "#c9671f", l: "#fff1dd", e: "#ff8fa8", k: "#2b1b12", n: "#ff6f8d", c: "#d9a066", t: "#a8672b", g: "#a493d6", gd: "#6e5aa8", b: "#7b5cc9", bo: "#ffb25e", r: "#ff8a3d" };
  function catBase(f) { return [[5, 7, 16, 8, "o"], [7, 13, 12, 2, "l"], [9, 7, 2, 3, "s"], [13, 7, 2, 3, "s"], [17, 7, 2, 3, "s"], [19, 3, 9, 9, "o"], [19, 0, 3, 3, "o"], [25, 0, 3, 3, "o"], [20, 1, 1, 2, "e"], [26, 1, 1, 2, "e"], [24, 8, 4, 4, "l"], [27, 8, 1, 1, "n"]].concat(f); }
  var TAIL = [[3, 10, 3, 2, "o"], [2, 6, 2, 5, "o"], [2, 3, 2, 3, "o"], [2, 1, 2, 2, "s"]];
  var EYE = [[23, 6, 2, 2, "k"]];
  var CAT = {
    run: [
      TAIL.concat(EYE, [[6, 14, 3, 6, "o"], [6, 18, 3, 2, "l"], [17, 14, 3, 6, "o"], [17, 18, 3, 2, "l"], [10, 14, 3, 3, "o"], [13, 14, 3, 3, "o"]]),
      TAIL.concat(EYE, [[10, 14, 3, 6, "o"], [10, 18, 3, 2, "l"], [13, 14, 3, 6, "o"], [13, 18, 3, 2, "l"], [6, 14, 3, 3, "o"], [17, 14, 3, 3, "o"]])
    ],
    jump: TAIL.concat(EYE, [[1, 13, 6, 2, "o"], [20, 13, 6, 2, "o"], [0, 13, 1, 2, "l"], [26, 13, 1, 2, "l"]]),
    dead: TAIL.concat([[23, 5, 1, 1, "k"], [25, 5, 1, 1, "k"], [24, 6, 1, 1, "k"], [23, 7, 1, 1, "k"], [25, 7, 1, 1, "k"], [25, 10, 3, 1, "k"], [6, 14, 3, 6, "o"], [6, 18, 3, 2, "l"], [17, 14, 3, 6, "o"], [17, 18, 3, 2, "l"]])
  };
  CAT.run = CAT.run.map(catBase); CAT.jump = catBase(CAT.jump); CAT.dead = catBase(CAT.dead);
  var DUCK = [0, 1].map(function (f) {
    return [[0, 6, 5, 2, "o"], [0, 5, 2, 1, "s"], [4, 5, 20, 7, "o"], [6, 10, 16, 2, "l"], [9, 5, 2, 3, "s"], [14, 5, 2, 3, "s"], [20, 5, 2, 3, "s"],
      [22, 3, 9, 9, "o"], [22, 0, 3, 3, "o"], [28, 0, 3, 3, "o"], [23, 1, 1, 2, "e"], [29, 1, 1, 2, "e"], [27, 7, 4, 4, "l"], [30, 7, 1, 1, "n"], [26, 5, 2, 2, "k"],
      f ? [7, 11, 3, 3, "o"] : [9, 11, 3, 2, "o"], f ? [18, 11, 3, 2, "o"] : [17, 11, 3, 3, "o"], f ? [12, 11, 3, 2, "o"] : [13, 11, 3, 3, "o"]];
  });
  var BOX_S = [[0, 0, 10, 10, "c"], [4, 0, 2, 10, "t"], [0, 0, 10, 2, "t"]];
  var BOX_L = [[0, 0, 12, 16, "c"], [5, 0, 2, 16, "t"], [0, 0, 12, 2, "t"], [0, 7, 12, 1, "t"]];
  var DOG = [0, 1].map(function (f) {                       // mira a la izquierda
    return [[4, 5, 16, 8, "g"], [2, 3, 3, 2, "gd"], [18, 1, 8, 8, "g"], [19, 0, 3, 4, "gd"], [23, 5, 3, 3, "l"], [22, 3, 1, 1, "k"], [17, 6, 2, 6, "r"], [25, 5, 1, 1, "k"],
      f ? [5, 12, 3, 6, "g"] : [5, 12, 3, 4, "g"], f ? [16, 12, 3, 4, "g"] : [16, 12, 3, 6, "g"], f ? [9, 12, 3, 4, "g"] : [9, 12, 3, 6, "g"], f ? [13, 12, 3, 6, "g"] : [13, 12, 3, 4, "g"]];
  });
  var BIRD = [0, 1].map(function (f) {
    return [[4, 5, 12, 5, "b"], [0, 6, 4, 2, "bo"], [12, 3, 4, 3, "b"], [13, 4, 1, 1, "k"], [14, 6, 4, 2, "b"], f ? [7, 0, 6, 5, "b"] : [7, 10, 6, 5, "b"]];
  });
  var SIZE = { box1: [10, 10], box2: [12, 16], dog: [26, 18], bird: [20, 15] };

  /* ---------- Letras de 3x5 para el marcador ---------- */
  var F35 = { "0": "111101101101111", "1": "010110010010111", "2": "111001111100111", "3": "111001111001111", "4": "101101111001001", "5": "111100111001111", "6": "111100111101111", "7": "111001001001001", "8": "111101111101111", "9": "111101111001111",
    H: "101101111101101", I: "111010010010111", G: "111100101101111", A: "111101111101101", M: "101111111101101", E: "111100111100111", O: "111101101101111", V: "101101101101010", R: "111101111110101" };
  function txt(c, s, x, y, u, col) {
    c.fillStyle = col;
    for (var i = 0; i < s.length; i++) {
      var g = F35[s[i]];
      if (g) for (var k = 0; k < 15; k++) if (g[k] === "1") c.fillRect(x + ((k % 3) + i * 4) * u, y + Math.floor(k / 3) * u, u, u);
    }
  }

  /* ---------- Estado ---------- */
  var dlg, cv, ctx, hint, live, cups, btnJump, btnDuck;
  var st = "idle", raf = 0, last = 0, acc = 0, hold = 0;
  var cat, obs, clouds, stars, dist, speed, score, best, gap, frame, flash, keys = { down: false };
  best = parseInt(CP.store.get("cp-run-best"), 10) || 0;

  function reset() {
    cat = { y: 0, vy: 0, air: false, duck: false };
    obs = []; dist = 0; speed = 5; score = 0; gap = 320; frame = 0; flash = 0;
    clouds = [{ x: 120, y: 26, w: 22 }, { x: 330, y: 44, w: 18 }, { x: 520, y: 20, w: 26 }];
    stars = []; for (var i = 0; i < 26; i++) stars.push({ x: Math.random() * W, y: Math.random() * 78, a: 0.4 + Math.random() * 0.6 });
  }

  /* ---------- Dibujo ---------- */
  function sprite(list, x, y, ink, flip, w) {
    var i, r;
    ctx.fillStyle = ink;
    for (i = 0; i < list.length; i++) {                     // contorno: cada pieza un píxel más grande
      r = list[i]; var rx = flip ? w - r[0] - r[2] : r[0];
      ctx.fillRect(Math.round(x + (rx - 1) * PX), Math.round(y + (r[1] - 1) * PX), (r[2] + 2) * PX, (r[3] + 2) * PX);
    }
    for (i = 0; i < list.length; i++) {
      r = list[i]; var fx = flip ? w - r[0] - r[2] : r[0];
      ctx.fillStyle = COL[r[4]];
      ctx.fillRect(Math.round(x + fx * PX), Math.round(y + r[1] * PX), r[2] * PX, r[3] * PX);
    }
  }
  function stage() {
    var pal = root.getAttribute("data-theme") === "dark" ? NOCHE : DIA, n = pal.length;
    var k = Math.floor(score / PASO), p = (score % PASO) - (PASO - TRANS), t = p > 0 ? p / TRANS : 0;
    t = t * t * (3 - 2 * t);
    var a = pal[k % n], b = pal[(k + 1) % n];
    return { top: mix(a[0], b[0], t), bot: mix(a[1], b[1], t) };
  }
  function disc(cx, cy, r, col) {
    ctx.fillStyle = col;
    for (var dy = -r; dy < r; dy += 2) { var hw = Math.round(Math.sqrt(r * r - dy * dy) / 2) * 2; ctx.fillRect(cx - hw, cy + dy, hw * 2, 2); }
  }
  function draw() {
    var sg = stage(), g = ctx.createLinearGradient(0, 0, 0, GY);
    g.addColorStop(0, sg.top); g.addColorStop(1, sg.bot);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var l = (lum(sg.top) + lum(sg.bot)) / 2, night = Math.max(0, Math.min(1, (0.55 - l) / 0.3)), ink = l > 0.5 ? "#3a2478" : "#f3eaff";
    var i;
    if (night > 0.05) { ctx.fillStyle = "#fff6e0"; for (i = 0; i < stars.length; i++) { ctx.globalAlpha = stars[i].a * night; ctx.fillRect(Math.round(stars[i].x), Math.round(stars[i].y), 2, 2); } ctx.globalAlpha = 1; }
    // sol y luna en píxeles
    ctx.globalAlpha = 1 - night; disc(512, 36, 12, "#ffb25e");
    ctx.globalAlpha = night; disc(512, 36, 12, "#fff3d6"); disc(519, 32, 10, sg.top);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffffff"; ctx.globalAlpha = 0.55 * (1 - night) + 0.12 * night;
    for (i = 0; i < clouds.length; i++) { var c = clouds[i], cx = Math.round(c.x), cy = c.y; ctx.fillRect(cx, cy + 4, c.w * 2, 4); ctx.fillRect(cx + 6, cy, c.w, 4); ctx.fillRect(cx + 4, cy + 8, c.w * 2 - 8, 2); }
    ctx.globalAlpha = 1;
    // suelo
    ctx.fillStyle = ink; ctx.fillRect(0, GY, W, 2);
    ctx.globalAlpha = 0.35; for (i = 0; i < 26; i++) { var gx = ((i * 97 - dist * 1) % W + W) % W; ctx.fillRect(Math.round(gx), GY + 6 + (i % 3) * 6, 3 + (i % 3) * 3, 2); } ctx.globalAlpha = 1;
    // obstáculos
    for (i = 0; i < obs.length; i++) {
      var o = obs[i], sp = o.k === "bird" ? BIRD[(frame >> 3) & 1] : o.k === "dog" ? DOG[(frame >> 3) & 1] : o.k === "box1" ? BOX_S : BOX_L;
      var sz = SIZE[o.k];
      if (o.n && o.n > 1 && (o.k === "box1" || o.k === "box2")) { for (var q = 0; q < o.n; q++) sprite(sp, o.x + q * (sz[0] + 1) * PX, o.y, ink, false, sz[0]); }
      else sprite(sp, o.x, o.y, ink, o.k === "dog", sz[0]);
    }
    // gato
    var cs = st === "dead" ? CAT.dead : cat.air ? CAT.jump : cat.duck ? DUCK[(frame >> 3) & 1] : CAT.run[(frame >> 3) & 1];
    var ch = cat.duck && !cat.air && st !== "dead" ? 14 : 20;
    sprite(cs, 40, GY - cat.y - ch * PX, ink, false, 28);
    // marcador
    var sc = ("00000" + score).slice(-5), hi = ("00000" + best).slice(-5);
    txt(ctx, "HI", 410, 8, 3, ink); txt(ctx, hi, 440, 8, 3, ink);
    ctx.globalAlpha = 1; txt(ctx, sc, 510, 8, 3, ink);
    if (flash > 0 && (flash >> 2) % 2 === 0) { ctx.globalAlpha = 0.5; txt(ctx, sc, 510, 8, 3, "#ff8a3d"); ctx.globalAlpha = 1; }
    if (st === "dead") { txt(ctx, "GAME", 206, 62, 5, ink); txt(ctx, "OVER", 314, 62, 5, ink); }
  }

  /* ---------- Lógica (60 pasos por segundo) ---------- */
  function box(o) {
    var s = SIZE[o.k], n = o.n || 1, w = (o.k === "box1" || o.k === "box2") ? n * s[0] + (n - 1) : s[0];
    return { x: o.x + 3, y: o.y + 3, w: w * PX - 6, h: s[1] * PX - 6 };
  }
  function spawn() {
    var r = Math.random(), k, n = 1, y;
    if (score > 150 && r < 0.26) { k = "bird"; y = GY - [34, 62, 100][Math.floor(Math.random() * 3)]; }
    else if (score > 60 && r < 0.5) k = "dog";
    else { k = Math.random() < 0.5 ? "box1" : "box2"; n = 1 + Math.floor(Math.random() * (score > 200 ? 3 : 2)); }
    obs.push({ k: k, n: n, x: W + 20, y: y != null ? y : GY - SIZE[k][1] * PX });
    gap = (200 + speed * 24) * (1 + Math.random() * 0.9);
  }
  function step() {
    frame++;
    speed = Math.min(11, speed + 0.0006);
    dist += speed; score = Math.floor(dist * 0.025);
    if (score > 0 && score % 100 === 0 && !flash && score !== step.l) { flash = 40; step.l = score; }
    if (flash) flash--;
    var i;
    if (cat.air) {
      cat.vy -= keys.down ? 1.3 : 0.6; cat.y += cat.vy;
      if (cat.y <= 0) { cat.y = 0; cat.vy = 0; cat.air = false; }
    }
    cat.duck = keys.down && !cat.air;
    for (i = 0; i < clouds.length; i++) { clouds[i].x -= speed * 0.25; if (clouds[i].x < -80) { clouds[i].x = W + Math.random() * 120; clouds[i].y = 14 + Math.random() * 44; } }
    for (i = 0; i < stars.length; i++) { stars[i].x -= speed * 0.05; if (stars[i].x < 0) stars[i].x = W; }
    gap -= speed;
    if (gap <= 0) spawn();
    var hb = { x: 40 + 6, y: GY - cat.y - (cat.duck ? 14 : 20) * PX + 4, w: (cat.duck ? 30 : 24) * PX - 12, h: (cat.duck ? 14 : 20) * PX - 6 };
    for (i = obs.length - 1; i >= 0; i--) {
      var o = obs[i]; o.x -= speed * (o.k === "dog" ? 1.22 : o.k === "bird" ? 1.1 : 1);
      var b = box(o);
      if (hb.x < b.x + b.w && hb.x + hb.w > b.x && hb.y < b.y + b.h && hb.y + hb.h > b.y) { over(); return; }
      if (o.x < -120) obs.splice(i, 1);
    }
  }
  function over() {
    st = "dead";
    if (score > best) { best = score; CP.store.set("cp-run-best", String(best)); }
    if (CP.ach && CP.ach.score) CP.ach.score(score);
    draw(); showCups();
    hint.textContent = "Fin de la partida. Espacio, flecha arriba o un toque para reintentar.";
    live.textContent = "Fin de la partida. Puntos: " + score + ". Récord: " + best + ".";
    cancelAnimationFrame(raf); raf = 0;
    if (CP.pet && CP.pet.say) setTimeout(function () { CP.pet.say(score >= 100 ? "¡" + score + " puntos! Corres mejor que yo." : "Casi. Inténtalo otra vez.", 2400); }, 300);
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    acc += Math.min(now - last, 100); last = now;
    while (acc >= 16.667) { acc -= 16.667; if (st === "run") { step(); if (st !== "run") return; } }
    draw();
  }
  function start() {
    reset(); st = "run"; last = performance.now(); acc = 0;
    hint.textContent = "Salta con espacio, flecha arriba o toca la pantalla. Agáchate con flecha abajo.";
    live.textContent = "";
    if (!raf) raf = requestAnimationFrame(loop);
  }
  function jump() {
    if (st === "idle" || st === "dead") { start(); jump(); return; }
    if (st === "paused") { st = "run"; last = performance.now(); return; }
    if (!cat.air) { cat.air = true; cat.vy = 10.2; cat.duck = false; }
  }
  function showCups() {
    cups.innerHTML = TROFEOS.map(function (t) {
      var on = best >= t[0];
      return '<li class="' + (on ? "got" : "") + '"><svg class="icon" aria-hidden="true"><use href="#i-emoji_events"/></svg><span><b>' + t[1] + "</b><small>" + t[0] + " puntos" + (on ? " · conseguido" : "") + "</small></span></li>";
    }).join("");
  }

  /* ---------- Ventana ---------- */
  function build() {
    dlg = document.createElement("dialog");
    dlg.id = "game"; dlg.className = "dialog game-dlg"; dlg.setAttribute("aria-labelledby", "game-title");
    dlg.innerHTML = '<div class="dialog-body"><div class="dialog-head"><h3 id="game-title">Gato Runner</h3><button class="btn btn-text rip game-x" type="button" aria-label="Cerrar el juego" data-close>Cerrar</button></div>' +
      '<div class="game-wrap" tabindex="0" role="application" aria-label="Gato Runner. Espacio o flecha arriba para saltar, flecha abajo para agacharse."><canvas class="game-cv" width="' + W + '" height="' + H + '" aria-hidden="true"></canvas></div>' +
      '<p class="game-hint"></p><div class="game-btns"><button class="btn btn-tonal" type="button" data-a="jump">Saltar</button><button class="btn btn-tonal" type="button" data-a="duck">Agacharse</button></div>' +
      '<ul class="game-cups"></ul><p class="sr-only" aria-live="polite"></p></div>';
    document.body.appendChild(dlg);
    cv = dlg.querySelector("canvas"); ctx = cv.getContext("2d"); ctx.imageSmoothingEnabled = false;
    hint = dlg.querySelector(".game-hint"); cups = dlg.querySelector(".game-cups"); live = dlg.querySelector(".sr-only");
    btnJump = dlg.querySelector('[data-a="jump"]'); btnDuck = dlg.querySelector('[data-a="duck"]');
    dlg.querySelector("[data-close]").addEventListener("click", close);
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) close(); });
    dlg.addEventListener("close", halt);
    var wrap = dlg.querySelector(".game-wrap");
    wrap.addEventListener("pointerdown", function (e) { e.preventDefault(); wrap.focus(); jump(); });
    btnJump.addEventListener("pointerdown", function (e) { e.preventDefault(); jump(); });
    btnDuck.addEventListener("pointerdown", function (e) { e.preventDefault(); keys.down = true; });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (n) { btnDuck.addEventListener(n, function () { keys.down = false; }); });
  }
  function halt() { cancelAnimationFrame(raf); raf = 0; if (st === "run") st = "paused"; keys.down = false; }
  function close() { if (dlg && dlg.open) CP.closeDialog(dlg); }
  function open() {
    if (!dlg) build();
    if (dlg.open) return;
    if (st !== "paused") { reset(); st = "idle"; }
    showCups();
    hint.textContent = "Pulsa espacio, flecha arriba o toca la pantalla para empezar.";
    CP.openDialog(dlg);
    var wrap = dlg.querySelector(".game-wrap"); setTimeout(function () { wrap.focus(); }, 60);
    last = performance.now(); acc = 0;
    if (!raf) raf = requestAnimationFrame(loop);
    draw();
  }

  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target, typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
    if (dlg && dlg.open) {
      if (e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W" || e.key === "Enter") { e.preventDefault(); if (!e.repeat) jump(); }
      else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") { e.preventDefault(); keys.down = true; }
      return;
    }
    if (!typing && (e.key === "g" || e.key === "G") && !document.querySelector("dialog[open]")) { e.preventDefault(); open(); }
  });
  document.addEventListener("keyup", function (e) { if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") keys.down = false; });
  document.addEventListener("visibilitychange", function () { if (document.hidden && st === "run") { st = "paused"; hint && (hint.textContent = "En pausa. Pulsa espacio para seguir."); } });

  CP.game = { open: open, close: close };

  /* una sola pista, sin insistir */
  try {
    if (!sessionStorage.getItem("cp-juego-pista") && !best) setTimeout(function () {
      if (document.hidden || document.querySelector("dialog[open]")) return;
      sessionStorage.setItem("cp-juego-pista", "1");
      if (CP.pet && CP.pet.say) CP.pet.say("Psst… pulsa G y jugamos a correr.", 3200);
    }, 60000);
  } catch (e) { /* sin almacenamiento */ }
})();
