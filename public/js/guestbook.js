/* Buzón: envía y muestra mensajes (SITE.guestbook.api, ver functions/api/guestbook.js). Tablón en bucle con pausa, reacciones y moderación desde el panel. */
(function () {
  "use strict";
  var CP = window.CP, $ = CP.$, esc = CP.esc;
  var cfg = (window.SITE && window.SITE.guestbook) || {};
  var MAX = cfg.maxLength || 280;
  var KEY = "cp-buzon";
  var endpoint = (cfg.endpoint || "").trim();
  var api = cfg.api === undefined ? "/api/guestbook" : (cfg.api || "");
  var serverMode = false, token = "", tsId = null;

  var form = $("#gb-form"), nameIn = $("#gb-name"), textIn = $("#gb-text");
  var count = $("#gb-count"), list = $("#gb-list"), send = $("#gb-send"), hp = $("#gb-hp");
  var fName = $("#f-name"), fText = $("#f-text");
  var rtf = window.Intl && Intl.RelativeTimeFormat ? new Intl.RelativeTimeFormat("es", { numeric: "auto" }) : null;

  textIn.maxLength = MAX;
  count.textContent = "0/" + MAX;
  $("#gb-note").textContent = endpoint
    ? "Tu mensaje me llegará directamente. Gracias por escribir."
    : "Por ahora los mensajes se guardan solo en este navegador: yo no los recibo.";
  $("#gb-title").textContent = endpoint ? "Lo que has enviado desde aquí" : "Mensajes en este navegador";

  /* Comparte los mensajes con el resto de la pagina (mensajes flotando del inicio) */
  function publish(items) {
    CP.msgs = (items || []).map(function (m) { return { name: m.name, text: m.text }; });
    document.dispatchEvent(new CustomEvent("cp:msgs", { detail: CP.msgs }));
  }

  /* ---------- Reacciones: corazon (positiva) o calavera (negativa) ----------
     Solo una por mensaje: al elegir la otra se quita la anterior; volver a tocar la tuya la quita.
     Con Cloudflare se guardan en D1 (/api/reactions); en local, solo en este navegador. */
  var RX = [["s-heart", "Me encanta", "heart"], ["s-skull", "No me gusta", "skull"]];
  var rxKey = "cp-rx2", rxMine = {}, rxCount = {}, voter = "";
  try { rxMine = JSON.parse(localStorage.getItem(rxKey) || "{}") || {}; } catch (e) { rxMine = {}; }
  try { voter = localStorage.getItem("cp-voter") || ""; } catch (e) {}
  if (!/^[a-z0-9]{12,48}$/.test(voter)) {
    voter = "";
    try { var u = new Uint8Array(12); crypto.getRandomValues(u); voter = Array.prototype.map.call(u, function (x) { return (x < 16 ? "0" : "") + x.toString(16); }).join(""); }
    catch (e) { voter = (Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2) + "000000000000").slice(0, 16); }
    try { localStorage.setItem("cp-voter", voter); } catch (e) {}
  }
  function rxSave() { try { localStorage.setItem(rxKey, JSON.stringify(rxMine)); } catch (e) {} }
  function rxLocalId(m) { return "l|" + String(m.name || "") + "|" + String(m.text || "").slice(0, 48); }
  function rxKeyOf(m) { return m.srv && m.id ? "s" + m.id : rxLocalId(m); }
  /* Conteo mostrado: en servidor lo que diga D1; en local, solo tu propia reaccion */
  function rxNums(key) {
    var c = rxCount[key], mine = rxMine[key] || "";
    if (c) return { heart: c.h, skull: c.s, m: mine };
    return { heart: mine === "heart" ? 1 : 0, skull: mine === "skull" ? 1 : 0, m: mine };
  }
  function rxBar(m) {
    var key = rxKeyOf(m), n = rxNums(key);
    return '<div class="rx" role="group" aria-label="Reacciones" data-rx="' + esc(key) + '">' + RX.map(function (r) {
      var on = n.m === r[2];
      return '<button class="rx-b" type="button" data-k="' + r[2] + '" aria-pressed="' + on + '" title="' + r[1] + '" aria-label="' + r[1] + '"' + (on ? ' data-on="1"' : "") + ">" +
        '<svg class="icon" aria-hidden="true"><use href="#' + r[0] + '"/></svg><b>' + (n[r[2]] || "") + "</b></button>";
    }).join("") + "</div>";
  }
  function rxPaint(key, pop) {
    var n = rxNums(key);
    Array.prototype.forEach.call(list.querySelectorAll(".rx"), function (bar) {
      if (bar.getAttribute("data-rx") !== key) return;
      RX.forEach(function (r) {
        var x = bar.querySelector('.rx-b[data-k="' + r[2] + '"]'), on = n.m === r[2];
        x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on));
        x.lastChild.textContent = n[r[2]] || "";
        if (on && pop === r[2]) { x.classList.remove("rxpop"); void x.offsetWidth; x.classList.add("rxpop"); }
      });
    });
  }
  function rxPaintAll() {
    var seen = {};
    Array.prototype.forEach.call(list.querySelectorAll(".rx"), function (bar) {
      var k = bar.getAttribute("data-rx"); if (!seen[k]) { seen[k] = 1; rxPaint(k); }
    });
  }
  CP.reactFx = function (b) {
    if (CP.reduceMotion || !b.animate) return;
    var r = b.getBoundingClientRect(), n = CP.lite ? 3 : 6, i;
    for (i = 0; i < n; i++) {
      var d = document.createElement("i"); d.setAttribute("aria-hidden", "true"); d.className = "rx-fx";
      d.style.cssText = "left:" + (r.left + r.width / 2) + "px;top:" + (r.top + r.height / 2) + "px";
      document.body.appendChild(d);
      var a = (i / n) * Math.PI * 2 + Math.random(), k = 22 + Math.random() * 18;
      d.animate([{ transform: "translate(-50%,-50%) scale(.4)", opacity: 1 }, { transform: "translate(" + Math.cos(a) * k + "px," + (Math.sin(a) * k - 10) + "px) scale(1)", opacity: 0 }], { duration: 650, easing: "cubic-bezier(.2,.8,.3,1)" }).onfinish = (function (x) { return function () { x.remove(); }; })(d);
    }
  };
  /* Pide a D1 los conteos (y tu reaccion) de los mensajes que se ven */
  function rxLoad(items) {
    var ids = items.filter(function (m) { return m.id; }).map(function (m) { return m.id; });
    if (!ids.length) return;
    fetch("/api/reactions?ids=" + ids.join(",") + "&v=" + voter, { headers: { Accept: "application/json" }, cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (d) {
        if (!d || d.ok !== true) return;
        Object.keys(d.r || {}).forEach(function (id) {
          var c = d.r[id]; rxCount["s" + id] = { h: c.h, s: c.s };
          if (c.m) rxMine["s" + id] = c.m; else delete rxMine["s" + id];
        });
        rxSave(); rxPaintAll();
      }).catch(function () {});
  }
  list.addEventListener("click", function (e) {
    var b = e.target.closest(".rx-b"); if (!b) return;
    var bar = b.closest(".rx"), key = bar.getAttribute("data-rx"), k = b.dataset.k;
    var prev = rxMine[key] || "", next = prev === k ? "" : k;
    var srv = key.charAt(0) === "s", before = rxCount[key] ? { h: rxCount[key].h, s: rxCount[key].s } : null;
    /* Respuesta inmediata: se ve al instante y luego se confirma con el servidor */
    if (srv && rxCount[key]) {
      if (prev) rxCount[key][prev === "heart" ? "h" : "s"] = Math.max(0, rxCount[key][prev === "heart" ? "h" : "s"] - 1);
      if (next) rxCount[key][next === "heart" ? "h" : "s"]++;
    }
    if (next) rxMine[key] = next; else delete rxMine[key];
    rxSave(); rxPaint(key, next);
    if (next && CP.reactFx) CP.reactFx(b);
    if (!srv) return;
    fetch("/api/reactions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: parseInt(key.slice(1), 10), kind: next || "none", voter: voter }) })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (d) {
        if (!d || d.ok !== true) return Promise.reject();
        rxCount[key] = { h: d.r.h, s: d.r.s };
        if (d.r.m) rxMine[key] = d.r.m; else delete rxMine[key];
        rxSave(); rxPaint(key);
      }).catch(function () {
        if (prev) rxMine[key] = prev; else delete rxMine[key];
        if (before) rxCount[key] = before;
        rxSave(); rxPaint(key);
        if (CP.toast) CP.toast("No se pudo guardar tu reacción. Inténtalo de nuevo.");
      });
  });

  /* ---------- Modo servidor (Cloudflare) ---------- */
  function serverItem(m) {
    return '<div class="msg-item"><div class="msg-avatar" aria-hidden="true">' + esc((m.name || "?").charAt(0).toUpperCase()) + "</div>" +
      '<div><div class="msg-meta"><b>' + esc(m.name) + "</b><time>" + esc(ago(m.t)) + "</time></div>" +
      '<p class="msg-text">' + esc(m.text) + "</p>" + rxBar(m) + "</div></div>";
  }
  function renderServer(items) {
    items = items.map(function (m) { m.srv = true; return m; });
    publish(items);
    if (!items.length) { list.innerHTML = emptyHTML(); return; }
    /* Tablon en bucle: la lista se duplica y se desliza sin fin (se detiene al tocarla) */
    var h = items.map(serverItem).join("");
    list.classList.toggle("loop", items.length > 2);
    list.style.setProperty("--dur", Math.max(14, items.length * 6) + "s");
    list.innerHTML = items.length > 2 ? '<div class="msg-track">' + h + h + "</div>" : h;
    rxLoad(items);
    if (items.length > 2) autoWall(list);
  }
  /* Tablon: avanza solo; al pasar el raton o tocarlo se detiene y se puede subir o bajar a voluntad */
  var wallRaf = 0;
  function autoWall(box) {
    cancelAnimationFrame(wallRaf);
    var track = box.firstElementChild, pos = 0, last = 0, hover = false, hold = false, holdT = 0, seen = true;
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    function half() { return track.scrollHeight / 2; }
    function pause() { hold = true; clearTimeout(holdT); holdT = setTimeout(function () { hold = false; pos = box.scrollTop; }, 2600); }
    box.onpointerenter = function (e) { if (e.pointerType === "mouse") hover = true; };
    box.onpointerleave = function (e) { if (e.pointerType === "mouse") { hover = false; pos = box.scrollTop; } };
    box.onwheel = box.ontouchstart = box.ontouchmove = box.onpointerdown = pause;
    box.onfocusin = function () { hover = true; };
    box.onfocusout = function () { hover = false; pos = box.scrollTop; };
    box.onscroll = function () {                         // la lista está duplicada: se enlaza sin saltos
      var h = half();
      if (box.scrollTop >= h) box.scrollTop -= h;
      else if (box.scrollTop <= 0 && (hover || hold)) box.scrollTop += h;
    };
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }).observe(box);
    function step(t) {
      if (!box.isConnected || !box.classList.contains("loop")) return;
      var dt = last ? Math.min(64, t - last) : 16; last = t;
      var calm = document.documentElement.classList.contains("calm");
      if (seen && !hover && !hold && !reduce && !calm && !document.hidden) {
        pos += 26 * dt / 1000;
        var h = half(); if (pos >= h) pos -= h;
        box.scrollTop = pos;
      } else pos = box.scrollTop;
      wallRaf = requestAnimationFrame(step);
    }
    wallRaf = requestAnimationFrame(step);
  }
  function loadTurnstile() {
    var key = cfg.turnstileSiteKey;
    if (!key) return;
    var box = $("#gb-ts");
    if (!box) return;
    var s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = function () {
      if (!window.turnstile) return;
      tsId = window.turnstile.render(box, { sitekey: key, theme: "auto", callback: function (t) { token = t; } });
    };
    document.head.appendChild(s);
  }
  if (api) {
    fetch(api, { headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (d) {
        if (!d || d.ok !== true) return;
        serverMode = true;
        $("#gb-note").textContent = "Todos los mensajes se revisan antes de publicarse. Gracias por escribir.";
        $("#gb-title").textContent = "Lo que han escrito";
        renderServer(d.items || []);
        loadTurnstile();
      }).catch(function () {});
  }

  /* ---------- Almacenamiento local ---------- */
  function load() {
    try { return JSON.parse(CP.store.get(KEY) || "[]"); } catch (e) { return []; }
  }
  function save(arr) { CP.store.set(KEY, JSON.stringify(arr.slice(-30))); }

  function ago(ts) {
    var s = Math.round((ts - Date.now()) / 1000), a = Math.abs(s);
    if (!rtf) return new Date(ts).toLocaleString("es");
    if (a < 45) return "ahora mismo";
    if (a < 3600) return rtf.format(Math.round(s / 60), "minute");
    if (a < 86400) return rtf.format(Math.round(s / 3600), "hour");
    return rtf.format(Math.round(s / 86400), "day");
  }
  function itemHTML(m) {
    return '<div class="msg-item" data-id="' + m.id + '">' +
      '<div class="msg-avatar" aria-hidden="true">' + esc((m.name || "?").charAt(0).toUpperCase()) + "</div>" +
      '<div><div class="msg-meta"><b>' + esc(m.name) + "</b><time>" + esc(ago(m.t)) + "</time></div>" +
      '<p class="msg-text">' + esc(m.text) + "</p>" + rxBar(m) + "</div>" +
      '<button class="icon-btn rip" type="button" data-del aria-label="Borrar este mensaje">' + CP.icon("delete") + "</button></div>";
  }
  function emptyHTML() {
    return '<div class="msgs-empty" id="gb-empty">' + CP.icon("forum") + "<p>Todavía no hay mensajes. ¡Sé el primero en dejar uno!</p></div>";
  }
  function render() {
    var arr = load();
    publish(arr.slice().reverse());
    list.innerHTML = arr.length ? arr.slice().reverse().map(itemHTML).join("") : emptyHTML();
  }
  render();

  list.addEventListener("click", function (e) {
    var b = e.target.closest("[data-del]");
    if (!b) return;
    var item = b.closest(".msg-item"), id = item.dataset.id;
    item.classList.add("removing");
    setTimeout(function () {
      save(load().filter(function (m) { return String(m.id) !== id; }));
      item.remove();
      if (!list.children.length) list.innerHTML = emptyHTML();
    }, CP.reduceMotion ? 0 : 380);
  });

  /* ---------- Formulario ---------- */
  textIn.addEventListener("input", function () {
    count.textContent = textIn.value.length + "/" + MAX;
    clearError(fText);
  });
  nameIn.addEventListener("input", function () { clearError(fName); });

  function setError(field, msg) {
    field.classList.add("invalid");
    field.querySelector(".msg").textContent = msg;
    field.classList.remove("shake");
    void field.offsetWidth;
    field.classList.add("shake");
  }
  function clearError(field) {
    field.classList.remove("invalid", "shake");
    field.querySelector(".msg").textContent = "";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = nameIn.value.trim(), text = textIn.value.trim();
    var ok = true;
    if (!name) { setError(fName, "Dime cómo te llamas"); ok = false; }
    if (!text) { setError(fText, "Escribe un mensaje"); ok = false; }
    if (!ok) { (name ? textIn : nameIn).focus(); return; }
    if (hp.value) { form.reset(); return; } // bots

    var label = send.querySelector(".btn-label");
    var oldLabel = label.textContent;
    send.disabled = true;
    label.textContent = "Enviando…";
    var sp = document.createElement("span");
    sp.className = "spinner";
    send.querySelector(".icon").replaceWith(sp);

    var done = function (ok2) {
      send.disabled = false;
      label.textContent = oldLabel;
      sp.replaceWith(Object.assign(document.createElement("span"), { innerHTML: CP.icon("send") }).firstChild);
      if (ok2 === 429) { CP.toast("Espera un momentito antes de enviar otro mensaje"); return; }
      if (!ok2) { CP.toast("No se pudo enviar. Inténtalo de nuevo en un momento."); return; }
      if (serverMode) {
        form.reset();
        count.textContent = "0/" + MAX;
        token = "";
        if (tsId !== null && window.turnstile) window.turnstile.reset(tsId);
        CP.toast("¡Mensaje enviado! Lo leeré pronto y aparecerá aquí", 4200);
        return;
      }

      var arr = load();
      arr.push({ id: Date.now(), t: Date.now(), name: name, text: text });
      save(arr);
      var empty = $("#gb-empty");
      if (empty) empty.remove();
      list.insertAdjacentHTML("afterbegin", itemHTML(arr[arr.length - 1]));
      form.reset();
      count.textContent = "0/" + MAX;
      CP.toast(endpoint ? "¡Mensaje enviado! Gracias" : "¡Guardado en este navegador!");
    };

    if (serverMode) {
      if (cfg.turnstileSiteKey && !token) { done(false); CP.toast("Confirma primero que no eres un robot"); return; }
      fetch(api, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name: name, message: text, token: token, website: hp.value })
      }).then(function (r) { done(r.ok ? true : (r.status === 429 ? 429 : false)); }).catch(function () { done(false); });
      return;
    }
    if (!endpoint) { setTimeout(function () { done(true); }, CP.reduceMotion ? 0 : 450); return; }
    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ name: name, message: text })
    }).then(function (r) { done(r.ok); }).catch(function () { done(false); });
  });
})();
