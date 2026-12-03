'use strict';
/* ==========================================================
   EMPEZAR DE NUEVO · borra el progreso pero conserva tus fichas,
   favoritas y listas. También se aplica a la copia en internet.
   ========================================================== */
const RESET_PARTS = [
  { k: 'learn', n: 'Progreso de repasos', d: 'Todas las palabras vuelven a ser nuevas y se borran las marcas «me la sé» y «difícil».' },
  { k: 'reads', n: 'Lecturas y estadísticas', d: 'Textos leídos, racha y minutos acumulados.' },
  { k: 'ls', n: 'Linguaskill y gramática', d: 'Ejercicios del examen hechos y lecciones de gramática marcadas.' }
];
function resetProgress(o) {
  const now = Date.now();
  if (o.learn) {
    LEARN = {}; store.set('learn', LEARN); LIB.forEach(x => { x.srs = null; });
    NOTES.forEach(n => { const own = n.srs && n.srs.own; n.srs = newSrs(); if (own) n.srs.own = own; n.srs.upd = now; n.upd = now; });
    saveNotes();
    Object.keys(MARKS).forEach(id => {
      const m = Object.assign({}, MARKS[id]); delete m.st; delete m.hard;
      if (m.fav || (m.labels || []).length) { m.upd = now; MARKS[id] = m; } else { delete MARKS[id]; TOMBS['mark:' + id] = now; }
    });
    saveMarks(); saveTombs();
    WORDS = {}; saveWords();
    RESETS.learn = now; RESETS.words = now;
  }
  if (o.reads) {
    READS = {}; saveReads(); HISTORY = []; store.set('history', HISTORY); STATS = {}; saveStats();
    RESETS.reads = now; RESETS.stats = now;
  }
  if (o.ls) {
    LSP = {}; saveLSP(); GPROG = {}; store.set('gprog', GPROG);
    RESETS.ls = now; RESETS.gprog = now;
  }
  store.set('resets', RESETS);
  POOL = []; updateBadge(); renderStreak();
  if (window.SYNC && SYNC.user) { SYNC.dirty = true; syncNow(); }
}
function openResetSheet() {
  openSheet(`
    <h3>Empezar de nuevo</h3>
    <p class="muted" style="font-size:14.5px;margin-top:0">Tus fichas, favoritas y listas se quedan. Marca lo que quieres borrar.</p>
    <div class="set-group" style="padding:0 0 4px">${RESET_PARTS.map(p => `<label class="switch"><span>${esc(p.n)}<span class="muted" style="display:block;font-size:13px;margin-top:2px">${esc(p.d)}</span></span><input type="checkbox" data-rs="${p.k}" checked></label>`).join('')}</div>
    <label class="lbl">Para confirmar, escribe EMPEZAR</label>
    <input class="input" id="rsC" autocapitalize="characters" autocomplete="off" spellcheck="false">
    <p class="meta" style="margin-top:8px">Antes de borrar se descarga una copia de seguridad. Si te arrepientes, la recuperas en Ajustes con «Importar copia».${window.SYNC && SYNC.user ? ' También se borra en tu cuenta de internet.' : ''}</p>
    <div class="row" style="margin-top:12px;gap:8px"><button class="btn grow" id="rsNo" type="button">Cancelar</button><button class="btn danger grow" id="rsGo" type="button" disabled>Borrar y empezar</button></div>`, () => {
    const ok = () => $('#rsC').value.trim().toUpperCase() === 'EMPEZAR' && $$('[data-rs]:checked').length > 0;
    const upd = () => { $('#rsGo').disabled = !ok(); };
    $('#rsC').addEventListener('input', upd); $$('[data-rs]').forEach(c => c.addEventListener('change', upd));
    $('#rsNo').onclick = closeSheet;
    $('#rsGo').onclick = () => {
      if (!ok()) return;
      try { exportBackup(); } catch (e) { if (!confirm('No he podido descargar la copia de seguridad. ¿Borro igualmente?')) return; }
      const o = {}; $$('[data-rs]:checked').forEach(c => { o[c.dataset.rs] = true; });
      resetProgress(o); closeSheet(); toast('Listo, empiezas de nuevo'); setTimeout(() => go('#home'), 300);
    };
  });
}
