// Part of the service worker. When a new version takes over, pages still showing the old saved copy open the new one.
// On a first visit there is no older version, so nothing reloads.
let replacing = false;
self.addEventListener('install', () => { replacing = !!self.registration.active; });
self.addEventListener('activate', e => {
  if (!replacing) return;
  const ready = self.clients.claim();
  e.waitUntil(ready);
  // Not part of waitUntil: the reload needs this worker, and this worker is only free once activation has ended.
  ready.then(() => self.clients.matchAll({ type: 'window' })).then(all => all.forEach(c => { c.navigate(c.url).catch(() => {}); }));
});

// A tap on a dose reminder brings Vitalis to the front, or opens it.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(all => all.length ? all[0].focus() : self.clients.openWindow(self.registration.scope)));
});
