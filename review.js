'use strict';
/* ==========================================================
   REPASOS · ajustes personalizables y modos exigentes
   - cuántas tarjetas, en qué orden y de qué listas
   - cuándo vuelve cada palabra (retención deseada de FSRS)
   - cómo te pregunta: escribir, completar, definición, audio, decirla
   ========================================================== */
let REV_T = null;
STOPPERS.push(() => clearInterval(REV_T));

const REV_PRESETS = {
  soft:    { n: 'Suave',      d: 'Solo tarjetas de dar la vuelta. Para días de poca energía.', v: { revDifficulty: 'soft', revRetention: 0.85, revStrict: false, revNoEasy: false, revTimer: 0, revHardAgain: false, revAutoGrade: false, revOrder: 'oldest' } },
  normal:  { n: 'Normal',     d: 'Tarjetas, y a partir del segundo acierto a veces la escribes.', v: { revDifficulty: 'normal', revRetention: 0.9, revStrict: false, revNoEasy: false, revTimer: 0, revHardAgain: false, revAutoGrade: false, revOrder: 'oldest' } },
  hard:    { n: 'Exigente',   d: 'Casi siempre escribes de memoria, por definición, por audio o completando frases. Sin botón Fácil, y lo difícil vuelve a salir.', v: { revDifficulty: 'hard', revRetention: 0.92, revStrict: false, revNoEasy: true, revTimer: 0, revHardAgain: true, revAutoGrade: false, revOrder: 'hardest' } },
  extreme: { n: 'Sin piedad', d: 'Nada de dar la vuelta. Ortografía estricta, tiempo limitado, y las palabras vuelven pronto.', v: { revDifficulty: 'extreme', revRetention: 0.95, revStrict: true, revNoEasy: true, revTimer: 20, revHardAgain: true, revAutoGrade: true, revOrder: 'hardest' } }
};

/* ---------- qué entra y en qué orden ---------- */
function revSort(l) {
  const o = S.revOrder || 'oldest';
  const due = x => (x.srs && x.srs.due) || 0;
  const lap = x => (x.srs && x.srs.lapses) || 0;
  const dif = x => (x.srs && x.srs.D) || 5;
  const stab = x => (x.srs && x.srs.S) || 0;
  const a = l.slice();
  if (o === 'hardest') a.sort((x, y) => (lap(y) - lap(x)) || (dif(y) - dif(x)) || (due(x) - due(y)));
  else if (o === 'weakest') a.sort((x, y) => (stab(x) - stab(y)) || (due(x) - due(y)));
  else a.sort((x, y) => due(x) - due(y));
  return a;
}
function revShape(list) {
  let l = list;
  const ex = S.revCats || {};
  if (Object.values(ex).some(v => v === false)) l = l.filter(x => ex[x.cat] !== false);
  const only = S.revLists || [];
  if (only.length) {
    const ids = new Set();
    only.forEach(id => { const L = LISTS.find(z => z.id === id); if (L) L.items.forEach(i => ids.add(i)); });
    if (ids.size) l = l.filter(x => ids.has(x.id));
  }
  l = revSort(l);
  if ((S.revMax || 0) > 0) l = l.slice(0, Math.max(0, S.revMax - (today().rev || 0)));
  return l;
}

/* ---------- cómo te pregunta ---------- */
const revFresh = n => !(n.srs && ((n.srs.reps || 0) > 0 || (n.srs.lapses || 0) > 0));
function revMaskDef(n) {
  let d = String(n.def || '');
  termWords(n.term).forEach(w => { if (w.length > 2) d = d.replace(new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\w*', 'gi'), '_____'); });
  return d;
}
/* devuelve 'type' | 'clozeType' | 'defType' | 'audioType' | 'say' | null (si es nueva o no hay formato posible) */
function revPickFront(n, clozeOk, dif) {
  if (revFresh(n)) return null;
  const F = S.revFormats || {};
  const w = termWords(n.term).length;
  const opts = [];
  if (F.type !== false && n.es && w <= 6) opts.push(['type', 3]);
  if (F.cloze !== false && clozeOk && n.es) opts.push(['clozeType', 3]);
  if (F.def !== false && n.def && w <= 6 && revMaskDef(n).length > 12) opts.push(['defType', dif === 'extreme' ? 4 : 2]);
  if (F.audio !== false && w <= 6 && TTS.ok) opts.push(['audioType', dif === 'extreme' ? 3 : 1.5]);
  if (F.say !== false && n.es && dif !== 'extreme') opts.push(['say', 1]);
  if (!opts.length) return null;
  let r = Math.random() * opts.reduce((a, o) => a + o[1], 0);
  for (const [k, p] of opts) { r -= p; if (r <= 0) return k; }
  return opts[0][0];
}
function revTypedFace(n, front) {
  if (front === 'defType') return `<div class="muted" style="font-size:13px;margin-top:12px">Definición</div><div class="ctx" style="font-size:19px;line-height:1.5;margin-top:6px">${esc(revMaskDef(n))}</div><div class="muted" style="font-size:13px;margin-top:12px">¿Qué palabra o expresión es? Escríbela en inglés</div>`;
  if (front === 'audioType') return `<div style="margin-top:14px"><button class="mini" id="cHear" style="width:64px;height:64px">${IC.speak}</button></div><div class="muted" style="font-size:13px;margin-top:12px">Escucha y escribe lo que oigas</div>`;
  return `${front === 'clozeType' ? `<div class="ctx" style="margin-top:12px;font-size:19px;line-height:1.5">${(blankIn(n.ex, n.term) || { html: esc(n.ex) }).html}</div>` : ''}<div class="term" style="margin-top:10px;font-size:${front === 'clozeType' ? 18 : 24}px">${esc(n.es)}</div><div class="muted" style="font-size:13px;margin-top:6px">Escríbelo en inglés</div>`;
}

/* ==========================================================
   PANTALLA · Ajustes de repaso
   ========================================================== */
function revDesc() {
  const r = S.revRetention || 0.9;
  const f = 81 / 19 * (Math.pow(r, -2) - 1);
  const txt = f < 0.95 ? 'Vuelven antes que con el ajuste normal: más repasos, pero se quedan más fijas.' : f > 1.05 ? 'Vuelven más tarde que con el ajuste normal: menos repasos, pero fallarás más.' : 'Es el ajuste normal de Anki y de la mayoría de apps.';
  return `Cuando te toque una palabra, la recordarás ${Math.round(r * 100)} de cada 100 veces. ${txt}`;
}
function renderRevSettings() {
  const sw = (key, label, hint) => `<label class="switch"><span>${label}${hint ? `<span class="muted" style="display:block;font-size:13px;margin-top:2px">${hint}</span>` : ''}</span><input type="checkbox" data-s="${key}" ${S[key] ? 'checked' : ''}></label>`;
  const F = S.revFormats || {};
  const fm = (k, label, hint) => `<label class="switch"><span>${label}<span class="muted" style="display:block;font-size:13px;margin-top:2px">${hint}</span></span><input type="checkbox" data-f="${k}" ${F[k] !== false ? 'checked' : ''}></label>`;
  const cats = Object.keys(LIB_CATS);
  const preset = S.revPreset && REV_PRESETS[S.revPreset] ? S.revPreset : 'custom';
  const only = S.revLists || [];
  $('#view').innerHTML = `
    <div class="h1">Ajustes de repaso</div>
    <p class="sub">Aquí decides lo difícil que quieres que sea. Elige un nivel y luego toca lo que quieras.</p>
    <div class="seg" id="rvPreset">${Object.entries(REV_PRESETS).map(([k, p]) => `<button class="${preset === k ? 'on' : ''}" data-p="${k}">${p.n}</button>`).join('')}</div>
    <p class="meta" id="rvPresetD" style="margin:-6px 4px 14px">${preset === 'custom' ? 'Personalizado: has cambiado algo a mano.' : esc(REV_PRESETS[preset].d)}</p>

    <div class="h2">Cómo te pregunto</div>
    <div class="card set-group">
      <p class="meta" style="margin:10px 0 0">Solo se usan en Exigente y Sin piedad. Las palabras que ves por primera vez siempre salen como tarjeta normal.</p>
      ${fm('type', 'Del español al inglés, escribiendo', 'Ves la traducción y escribes la palabra.')}
      ${fm('cloze', 'Frase con hueco, escribiendo', 'Completas la palabra que falta en una frase.')}
      ${fm('def', 'Adivinar por la definición en inglés', 'Lees qué significa y escribes qué palabra es.')}
      ${fm('audio', 'Escribir lo que oyes', 'Suena la palabra y la escribes.')}
      ${fm('say', 'Decirla en voz alta', 'Ves la traducción y la dices. Tú decides si has acertado.')}
    </div>

    <div class="h2">Exigencia</div>
    <div class="card set-group">
      ${sw('revStrict', 'Ortografía estricta', 'Una letra mal cuenta como fallo.')}
      ${sw('revNoEasy', 'Quitar el botón Fácil', 'Evita que te la pongas demasiado lejos.')}
      ${sw('revHardAgain', 'Lo difícil vuelve a salir', 'Si fallas o marcas Difícil, vuelve a salir en la misma sesión.')}
      ${sw('revAutoGrade', 'Corregir y avanzar solo', 'Al escribir, la nota la pone la app. Tú no eliges.')}
      <label class="lbl">Cuántas tarjetas pasan antes de que vuelva una fallada · <span id="v_revRepeat">${S.revRepeat || 3}</span></label><input type="range" data-s="revRepeat" data-num="1" min="1" max="10" step="1" value="${S.revRepeat || 3}" style="width:100%">
      <label class="lbl">Tiempo por tarjeta</label><select class="select" data-s="revTimer" data-num="1">${[[0, 'Sin límite'], [10, '10 segundos'], [15, '15 segundos'], [20, '20 segundos'], [30, '30 segundos'], [45, '45 segundos']].map(([v, t]) => `<option value="${v}" ${(S.revTimer || 0) === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
    </div>

    <div class="h2">Cuándo vuelve cada palabra</div>
    <div class="card set-group">
      <label class="lbl">Memoria objetivo · <span id="v_revRetention">${Math.round((S.revRetention || 0.9) * 100)}</span> %</label><input type="range" data-s="revRetention" data-num="1" data-scale="100" min="75" max="97" step="1" value="${Math.round((S.revRetention || 0.9) * 100)}" style="width:100%">
      <p class="meta" id="rvRetD" style="margin-top:6px">${esc(revDesc())}</p>
    </div>

    <div class="h2">Cuántas y cuáles</div>
    <div class="card set-group">
      <label class="lbl">Máximo de repasos al día (0 = sin límite)</label><input class="input" type="number" min="0" max="999" data-s="revMax" data-num="1" value="${S.revMax || 0}">
      <label class="lbl">Palabras nuevas de la biblioteca al día</label><input class="input" type="number" min="0" max="100" data-s="newPerDay" data-num="1" value="${S.newPerDay}">
      <label class="lbl">Tarjetas tuyas que entran nuevas al día</label><input class="input" type="number" min="0" max="300" data-s="newNotesPerDay" data-num="1" value="${S.newNotesPerDay}">
      <label class="lbl">En qué orden salen</label><select class="select" data-s="revOrder"><option value="oldest">Las que llevan más tiempo esperando</option><option value="hardest">Las más difíciles primero</option><option value="weakest">Las que peor recuerdo tengo primero</option><option value="random">Al azar</option></select>
      <label class="lbl">Qué tipos entran en los repasos</label>
      ${cats.map(c => `<label class="switch"><span>${esc(LIB_CATS[c].name)}</span><input type="checkbox" data-c="${c}" ${(S.revCats || {})[c] !== false ? 'checked' : ''}></label>`).join('')}
      ${LISTS.length ? `<label class="lbl">Repasar solo estas listas (ninguna marcada = todas)</label><div class="chips wrapchips" id="rvLists">${LISTS.map(L => `<button class="chip ${only.includes(L.id) ? 'active' : ''}" data-l="${esc(L.id)}">${esc(L.name)}</button>`).join('')}</div>` : ''}
    </div>
    <div class="row" style="margin-top:14px"><button class="btn grow" id="rvReset">Volver a Exigente</button><a class="btn primary grow" href="#ex/review">Empezar a repasar</a></div>
    <p class="meta" style="text-align:center;margin:14px 0">Los cambios se guardan solos.</p>`;
  $('#view').querySelectorAll('select[data-s="revOrder"]').forEach(s => { s.value = S.revOrder || 'oldest'; });
  const custom = () => { S.revPreset = 'custom'; $$('#rvPreset button').forEach(b => b.classList.remove('on')); $('#rvPresetD').textContent = 'Personalizado: has cambiado algo a mano.'; };
  $('#rvPreset').onclick = e => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    Object.assign(S, REV_PRESETS[b.dataset.p].v, { revPreset: b.dataset.p }); saveSettings(); updateBadge(); renderRevSettings();
  };
  $('#rvReset').onclick = () => { Object.assign(S, REV_PRESETS.hard.v, { revPreset: 'hard' }); saveSettings(); updateBadge(); renderRevSettings(); toast('Vuelto a Exigente'); };
  const v = $('#view');
  v.onchange = v.oninput = e => {
    const t = e.target, k = t.dataset.s;
    if (k) {
      let val = t.type === 'checkbox' ? t.checked : t.value;
      if (t.dataset.num) val = +val || 0;
      if (t.dataset.scale) val = val / +t.dataset.scale;
      S[k] = val;
      const lab = $('#v_' + k); if (lab) lab.textContent = t.dataset.scale ? Math.round(val * 100) : val;
      if (k === 'revRetention') $('#rvRetD').textContent = revDesc();
      if (['revStrict', 'revNoEasy', 'revHardAgain', 'revAutoGrade', 'revTimer', 'revRetention', 'revOrder'].includes(k)) custom();
      saveSettings(); updateBadge();
    } else if (t.dataset.f) {
      S.revFormats = Object.assign({}, S.revFormats, { [t.dataset.f]: t.checked }); saveSettings();
    } else if (t.dataset.c) {
      S.revCats = Object.assign({}, S.revCats, { [t.dataset.c]: t.checked }); saveSettings(); updateBadge();
    }
  };
  const ls = $('#rvLists');
  if (ls) ls.onclick = e => {
    const b = e.target.closest('[data-l]'); if (!b) return; b.classList.toggle('active');
    S.revLists = $$('#rvLists .chip.active').map(x => x.dataset.l); saveSettings(); updateBadge();
  };
}
addRoute('revset', renderRevSettings, 'words', 'Ajustes de repaso');
