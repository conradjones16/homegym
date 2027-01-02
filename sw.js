/* Offline: keep every file of the app. Change VERSION when a file changes. */
'use strict';
const VERSION = 'home-workout-v6';
const FILES = ['./', 'index.html', 'app.css', 'moves.js', 'core.js', 'figures.js', 'app.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  ...['bird_dog', 'bridge', 'bridge_one', 'cross_row', 'crunch', 'curl', 'db_calf', 'db_curl', 'db_goblet', 'db_lunge', 'db_ohp', 'db_press', 'db_rdl', 'db_rev_fly', 'db_row', 'db_stepup', 'dead_bug', 'easy_squats', 'fly', 'fly_incline', 'high_kneel_row', 'kneel_row', 'leg_curl', 'oh_press', 'press_seated', 'press_wide', 'pull_crunch', 'pulldown', 'pullover', 'punch', 'pushup_floor', 'rev_fly', 'side_leg', 'side_step', 'sit_stand', 'squat', 'squat_one', 'step_cardio', 'walk'].map((id) => 'img/' + id + '.webp')];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('home-workout-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).catch(() => e.request.mode === 'navigate' ? c.match('index.html') : Response.error()))));
});
