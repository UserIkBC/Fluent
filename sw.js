/* Service worker: guarda la app para que abra rápido y funcione sin conexión.
   Todo el contenido va incluido en la app. */
const CACHE = 'fluent-v10.1.0';
const SHELL = ["./", "index.html", "styles.css?v=10.1.0", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "icons/icon.svg", "fonts/newsreader.woff2", "fonts/newsreader-italic.woff2", "fonts/hanken.woff2", "config.js?v=10.1.0", "icons.js?v=10.1.0", "content/vocab_general.js?v=10.1.0", "content/vocab_general2.js?v=10.1.0", "content/vocab_general3.js?v=10.1.0", "content/vocab_expr.js?v=10.1.0", "content/vocab_expr2.js?v=10.1.0", "content/phrasal3.js?v=10.1.0", "content/chunks.js?v=10.1.0", "content/slang.js?v=10.1.0", "content/vocab_legal.js?v=10.1.0", "content/vocab_legal2.js?v=10.1.0", "content/grammar.js?v=10.1.0", "content/grammar2.js?v=10.1.0", "content/situations.js?v=10.1.0", "content/situations2.js?v=10.1.0", "content/pronunciation.js?v=10.1.0", "content/native.js?v=10.1.0", "content/dialogues.js?v=10.1.0", "content/connected.js?v=10.1.0", "content/freq.js?v=10.1.0", "content/books/index.js?v=10.1.0", "content/texts/index.js?v=10.1.0", "content/texts/s00.js", "content/texts/s01.js", "content/texts/s02.js", "content/texts/s03.js", "content/texts/s04.js", "content/texts/s05.js", "content/texts/s06.js", "content/texts/s07.js", "content/texts/s08.js", "content/monthly.js?v=10.1.0", "core.js?v=10.1.0", "reader.js?v=10.1.0", "library.js?v=10.1.0", "exercises.js?v=10.1.0", "vocab.js?v=10.1.0", "home.js?v=10.1.0", "mine.js?v=10.1.0", "review.js?v=10.1.0", "learn.js?v=10.1.0", "practice.js?v=10.1.0", "words.js?v=10.1.0", "content/ls/short.js?v=10.1.0", "content/ls/disc.js?v=10.1.0", "content/ls/mcc.js?v=10.1.0", "content/ls/open.js?v=10.1.0", "content/ls/comp5.js?v=10.1.0", "content/ls/comp2.js?v=10.1.0", "content/ls/para.js?v=10.1.0", "content/ls/sent.js?v=10.1.0", "content/ls/match.js?v=10.1.0", "content/ls/more_disc.js?v=10.1.0", "content/ls/more_mcc.js?v=10.1.0", "content/ls/more_open.js?v=10.1.0", "ls.js?v=10.1.0", "sync.js?v=10.1.0", "reset.js?v=10.1.0"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // APIs externas: directo a la red
  // red primero (para recibir siempre la última versión) y copia local si no hay conexión
  e.respondWith(
    fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request).then(m => m || caches.match('index.html')))
  );
});
