/* Ventana "Conóceme" del inicio (SITE.bio, skills y social). CP.openBio() la abre desde cualquier parte. */
(function () {
  "use strict";
  var CP = window.CP, S = window.SITE, $ = CP.$, esc = CP.esc, icon = CP.icon;
  if (!S) return;
  var ab = $("#ab"), abBody = $("#ab-body");
  var social = S.social || [];

  function firstSentence(t) {
    var m = String(t || "").match(/^.*?[.!?](\s|$)/);
    return (m ? m[0] : String(t || "")).trim();
  }

  function openBio() {
    if (!ab || !abBody) return;
    abBody.innerHTML =
      '<div class="dialog-head"><div class="avatar sm"><svg aria-hidden="true"><use href="#cat-mark"/></svg></div>' +
      '<div><h3 id="ab-title">' + esc(S.fullName) + '</h3><p class="muted label" style="margin-top:4px">' + esc(S.role) + "</p></div>" +
      '<button class="icon-btn rip" type="button" data-close aria-label="Cerrar">' + icon("close") + "</button></div>" +
      '<div class="about-text">' + (S.bio || []).map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("") + "</div>" +
      '<div class="skills chip-row">' + (S.skills || []).map(function (t) { return '<span class="chip plain static">' + esc(t) + "</span>"; }).join("") + "</div>" +
      '<h4 class="title-md" style="margin-top:4px">Encuéntrame</h4><div class="links">' +
      social.map(function (s) {
        var live = s.url && s.url !== "#";
        var inner = '<span class="lead-ico">' + icon(s.icon || "link") + "</span><span>" + esc(s.name) + (s.note ? "<small>" + esc(s.note) + "</small>" : "") + "</span>";
        return live
          ? '<a class="tile rip" href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + inner + icon("open_in_new", "tail") + "</a>"
          : '<div class="tile" style="opacity:.6">' + inner + '<span class="chip static" style="margin-left:auto">Pronto</span></div>';
      }).join("") + "</div>";
    CP.openDialog(ab);
  }
  CP.openBio = openBio;
  if (ab) ab.addEventListener("click", function (e) { if (e.target.closest("[data-close]")) CP.closeDialog(ab); });

  var hb = $("#hero-bio"); if (hb) hb.addEventListener("click", openBio);
  if (location.hash === "#acerca-bio") openBio();
})();
