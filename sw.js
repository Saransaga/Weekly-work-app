const CACHE = 'worklog-v2';
const ASSETS = ['./weekly_work_report_app.html','./manifest.json','./sw.js','./icon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS).catch(() => {})));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request).then(res => {
      if (res && res.ok) {
        const clone = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone));
      }
      return res;
    }).catch(() => caches.match('./weekly_work_report_app.html')))
  );
});

// Push from server (if you set up VAPID later)
self.addEventListener('push', e => {
  const data = e.data ? e.data.json() : { title: 'Work Log', body: "Don't forget to log today's work!" };
  e.waitUntil(self.registration.showNotification(data.title, {
    body: data.body, icon: './icon.svg', badge: './icon.svg',
    tag: 'daily-reminder', requireInteraction: false
  }));
});

// Periodic Background Sync (Android Chrome 80+)
self.addEventListener('periodicsync', e => {
  if (e.tag === 'daily-reminder') e.waitUntil(checkAndRemind());
});

async function checkAndRemind() {
  const clients = await self.clients.matchAll({ includeUncontrolled: true });
  if (clients.length > 0) return; // app is open, skip

  const data = await getStoredState();
  if (!data || !data.settings || !data.settings.notifEnabled) return;

  const todayStr = new Date().toISOString().split('T')[0];
  const hasToday = Array.isArray(data.entries) && data.entries.some(e => e.date === todayStr);
  if (hasToday) return;

  const [h, m] = (data.settings.notifTime || '17:30').split(':').map(Number);
  const now = new Date();
  if (now.getHours() < h || (now.getHours() === h && now.getMinutes() < m)) return;

  await self.registration.showNotification('Work Log Reminder', {
    body: "⏰ You haven't logged today's work yet!",
    icon: './icon.svg', badge: './icon.svg',
    tag: 'daily-reminder', requireInteraction: false
  });
}

function getStoredState() {
  return new Promise(resolve => {
    const req = indexedDB.open('worklog_idb', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onsuccess = () => {
      try {
        const tx = req.result.transaction('kv', 'readonly');
        const get = tx.objectStore('kv').get('state');
        get.onsuccess = () => resolve(get.result || null);
        get.onerror = () => resolve(null);
      } catch { resolve(null); }
    };
    req.onerror = () => resolve(null);
  });
}

function putStoredState(state) {
  return new Promise(resolve => {
    const req = indexedDB.open('worklog_idb', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onsuccess = () => {
      try {
        const tx = req.result.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(state, 'state');
        tx.oncomplete = resolve;
        tx.onerror = resolve;
      } catch { resolve(); }
    };
    req.onerror = resolve;
  });
}

// Messages from main page
self.addEventListener('message', e => {
  if (!e.data) return;

  if (e.data.type === 'SYNC_STATE') {
    putStoredState(e.data.state);
  }

  if (e.data.type === 'SCHEDULE_NOTIFICATION') {
    const { delay, title, body } = e.data;
    // SW stays alive ~30s after last event; for same-day reminders this works fine
    // For cross-day, periodic sync handles it
    const clamped = Math.min(Math.max(delay, 0), 3600000); // max 1h
    if (clamped > 0) {
      setTimeout(() => {
        self.registration.showNotification(title, {
          body, icon: './icon.svg', badge: './icon.svg', tag: 'daily-reminder'
        });
      }, clamped);
    }
  }
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clients => {
      for (const c of clients) if ('focus' in c) return c.focus();
      return self.clients.openWindow('./weekly_work_report_app.html');
    })
  );
});
