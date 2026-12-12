/* Calendario de fechas especiales del widget "Hoy" del inicio (pestañas Mes y Pronto).
   FIJAS: fechas que caen cada año el mismo día: [mes, día, nombre, tipo, icono].
   Tipos: "festivo" (festivo del país), "fecha" (conmemorativa), "personal" (tuya o de la página).
   Los festivos móviles de Colombia (ley Emiliani, Semana Santa...) se calculan solos; ajusta esa parte a tu país.
   Ejemplo de fecha personal:  [3, 14, "Aniversario de mi página", "personal", "celebration"], */
(function () {
  "use strict";

  var FIJAS = [
    [1, 1, "Año Nuevo", "festivo", "celebration"],
    [1, 6, "Día de Reyes", "festivo", "star"],            // festivo: se mueve al lunes siguiente (ver abajo)
    [2, 14, "San Valentín", "fecha", "favorite"],
    [3, 8, "Día de la Mujer", "fecha", "favorite"],
    [3, 19, "San José", "festivo", "stars"],
    [4, 22, "Día de la Tierra", "fecha", "park"],
    [4, 23, "Día del Idioma y del Libro", "fecha", "menu_book"],
    [5, 1, "Día del Trabajo", "festivo", "bolt"],
    [5, 15, "Día del Maestro", "fecha", "history_edu"],
    [5, 21, "Día de la Afrocolombianidad", "fecha", "groups"],
    [6, 5, "Día del Medio Ambiente", "fecha", "park"],
    [6, 21, "Día de la Música", "fecha", "music_note"],
    [6, 28, "Día del Orgullo", "fecha", "favorite"],
    [6, 29, "San Pedro y San Pablo", "festivo", "stars"],
    [7, 20, "Día de la Independencia de Colombia", "festivo", "flag"],
    [8, 7, "Batalla de Boyacá", "festivo", "flag"],
    [8, 8, "Día Internacional del Gato", "fecha", "pets"],
    [8, 15, "Asunción de la Virgen", "festivo", "stars"],
    [8, 26, "Día Internacional del Perro", "fecha", "pets"],
    [9, 13, "Día del Programador", "fecha", "code"],
    [10, 12, "Día de la Diversidad Étnica y Cultural", "festivo", "groups"],
    [10, 31, "Halloween (Día de las Brujas)", "fecha", "celebration"],
    [11, 1, "Todos los Santos", "festivo", "stars"],
    [11, 11, "Independencia de Cartagena", "festivo", "flag"],
    [12, 7, "Día de las Velitas", "fecha", "nightlight"],
    [12, 8, "Inmaculada Concepción", "festivo", "stars"],
    [12, 24, "Nochebuena", "fecha", "celebration"],
    [12, 25, "Navidad", "festivo", "celebration"],
    [12, 31, "Nochevieja", "fecha", "celebration"]
  ];
  /* Festivos que la ley colombiana pasa al lunes siguiente si no caen en lunes */
  var LUNES = { "1-6": 1, "3-19": 1, "6-29": 1, "8-15": 1, "10-12": 1, "11-1": 1, "11-11": 1 };

  function pascua(y) {                         // algoritmo de Meeus/Jones/Butcher
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4,
        f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
        i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
        mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, mes - 1, dia);
  }
  function sumar(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); return x; }
  function alLunes(d) { var w = d.getDay(); return w === 1 ? d : sumar(d, (8 - w) % 7); }
  /* n-ésimo día de la semana de un mes (n = -1 para el último). dow: 0 domingo ... 6 sábado */
  function enesimo(y, m, dow, n) {
    if (n > 0) { var d1 = new Date(y, m, 1), off = (dow - d1.getDay() + 7) % 7; return new Date(y, m, 1 + off + (n - 1) * 7); }
    var fin = new Date(y, m + 1, 0); return new Date(y, m, fin.getDate() - ((fin.getDay() - dow + 7) % 7));
  }

  var cache = {};
  function eventos(y) {
    if (cache[y]) return cache[y];
    var out = [], p = pascua(y);
    FIJAS.forEach(function (f) {
      var d = new Date(y, f[0] - 1, f[1]);
      if (LUNES[f[0] + "-" + f[1]]) d = alLunes(d);
      out.push({ date: d, name: f[2], kind: f[3], ic: f[4] });
    });
    out.push({ date: sumar(p, -3), name: "Jueves Santo", kind: "festivo", ic: "stars" });
    out.push({ date: sumar(p, -2), name: "Viernes Santo", kind: "festivo", ic: "stars" });
    out.push({ date: p, name: "Domingo de Pascua", kind: "fecha", ic: "stars" });
    out.push({ date: sumar(p, 43), name: "Ascensión del Señor", kind: "festivo", ic: "stars" });
    out.push({ date: sumar(p, 64), name: "Corpus Christi", kind: "festivo", ic: "stars" });
    out.push({ date: sumar(p, 71), name: "Sagrado Corazón", kind: "festivo", ic: "stars" });
    out.push({ date: enesimo(y, 3, 6, -1), name: "Día del Niño", kind: "fecha", ic: "star" });
    out.push({ date: enesimo(y, 4, 0, 2), name: "Día de la Madre", kind: "fecha", ic: "favorite" });
    out.push({ date: enesimo(y, 5, 0, 3), name: "Día del Padre", kind: "fecha", ic: "favorite" });
    out.push({ date: enesimo(y, 8, 6, 3), name: "Día del Amor y la Amistad", kind: "fecha", ic: "favorite" });
    /* Fechas propias del panel (tabla fechas): cada año, o solo en el año indicado */
    ((window.SITE || {}).fechas || []).forEach(function (f) {
      if (f.y && f.y !== y) return;
      out.push({ date: new Date(y, f.m - 1, f.d), name: f.name, kind: f.kind || "personal", ic: f.ic || "celebration" });
    });
    out.sort(function (a, b) { return a.date - b.date; });
    return (cache[y] = out);
  }

  window.CALENDAR = {
    /* Todos los eventos de un año (ordenados por fecha) */
    year: eventos,
    /* Eventos de un día concreto (puede haber más de uno) */
    on: function (y, m, d) {
      return eventos(y).filter(function (e) { return e.date.getMonth() === m && e.date.getDate() === d; });
    },
    /* Los próximos n eventos desde hoy (incluye los de hoy), mezclando este año y el siguiente */
    next: function (from, n) {
      var t0 = new Date(from.getFullYear(), from.getMonth(), from.getDate());
      return eventos(t0.getFullYear()).concat(eventos(t0.getFullYear() + 1)).filter(function (e) { return e.date >= t0; }).slice(0, n);
    }
  };
})();
