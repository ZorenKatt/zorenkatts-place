/* Zoren's Place — service worker retirado.
   La página dejó de ser una app instalable. Este archivo solo existe para que quien la tenía
   instalada o guardada reciba esta versión, borre sus copias y se quede con la página normal.
   Se puede eliminar cuando pasen unas semanas. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    try { for (const k of await caches.keys()) await caches.delete(k); } catch (err) { /* nada */ }
    try { await self.registration.unregister(); } catch (err) { /* nada */ }
    try {
      for (const c of await self.clients.matchAll({ type: "window" })) c.navigate(c.url).catch(() => {});
    } catch (err) { /* nada */ }
  })());
});
