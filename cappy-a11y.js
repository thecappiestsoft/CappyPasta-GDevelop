/* cappy-a11y v1 – fragmenty ze wzorca WCAG dla aplikacji CappySoft (kopia lokalna), ten sam plik w kursach silników gier.
   Działa na gotowym DOM-ie po każdym renderowaniu, więc nie wymaga zmian w app.js. Ładowany jako ostatni. */

// cappy-a11y v1 – announce (dostosowane: gdy otwarte jest okno, komunikat trafia do środka, bo reszta strony jest wtedy wyłączona)
const A11Y_LIVE = {};
function announce(text, urgent = false) {
  const id = urgent ? 'a11y-alert' : 'a11y-polite';
  const el = A11Y_LIVE[id] = A11Y_LIVE[id] || document.getElementById(id);
  if (!el || !text) return;
  clearTimeout(el._t);
  el._t = setTimeout(() => {
    const host = document.querySelector('dialog[open]') || document.body;
    if (el.parentNode !== host) host.append(el);
    el.textContent = '';
    // krótka przerwa, żeby czytnik ogłosił ten sam tekst ponownie
    el._t = setTimeout(() => { el.textContent = text; }, 50);
  }, 0);
}

(function () {
'use strict';
const $$ = (q, r = document) => [...r.querySelectorAll(q)], set = (e, k, v) => { if (v === null) { if (e.hasAttribute(k)) e.removeAttribute(k); } else if (e.getAttribute(k) !== String(v)) e.setAttribute(k, v); };
const FOC = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex="0"]';
const app = document.title.split(' · ')[0].split(' – ')[0];

/* ---------- opisy i role ---------- */
let scT = 0;
function scrolls() { $$('.app div, .app pre, .app ul, .app section, dialog[open] div').forEach(e => { const y = getComputedStyle(e), sc = e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(y.overflowX) || e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(y.overflowY); if (sc && !e.querySelector(FOC) && !e.hasAttribute('tabindex')) { e.tabIndex = 0; e.dataset.a11yS = '1'; if (!e.hasAttribute('role')) e.setAttribute('role', 'group'); if (!e.hasAttribute('aria-label') && !e.hasAttribute('aria-labelledby')) e.setAttribute('aria-label', e.matches('pre') || e.querySelector('code') ? 'Kod, przewijany' : 'Fragment przewijany'); } else if (e.dataset.a11yS && !sc) { e.removeAttribute('tabindex'); delete e.dataset.a11yS; } }); }
function fix() {
  $$('span.tab[aria-selected]').forEach(e => { if (e.getAttribute('role') !== 'tab') set(e, 'aria-selected', null); });
  $$('[role=tablist]').forEach(l => { const t = $$('[role=tab]', l); if (!t.length) { set(l, 'role', null); return; } if (t.some(e => e.getAttribute('aria-selected') === 'true')) t.forEach(e => set(e, 'tabindex', e.getAttribute('aria-selected') === 'true' ? 0 : -1)); });
  $$('.toast').forEach(e => { set(e, 'role', 'region'); set(e, 'aria-label', 'Powiadomienie'); }); /* ogłasza je announce() */ $$('#con, .log[aria-live], #pTask').forEach(e => set(e, 'aria-live', 'off'));
  $$('.brand > span').forEach(e => { set(e, 'role', 'heading'); set(e, 'aria-level', 1); });
  if (!document.querySelector('main')) $$('.center').forEach(e => { set(e, 'role', 'main'); set(e, 'id', 'main'); }); else set(document.querySelector('main'), 'id', 'main');
  $$('#stage[tabindex], #stage canvas[tabindex], canvas#cv[tabindex]').forEach(e => set(e, 'role', 'application')); $$('canvas:not([tabindex])').forEach(e => set(e, 'role', 'img')); $$('canvas[role=img]:not([aria-label])').forEach(e => set(e, 'aria-label', 'Podgląd gry'));
  $$('.pad[aria-label]').forEach(e => set(e, 'role', 'group')); $$('.sheet[aria-label]').forEach(e => set(e, 'role', 'group'));
  $$('[role=tree]').forEach(e => { if (!e.querySelector('[role=treeitem]')) set(e, 'role', 'group'); });
  $$('th').forEach(e => { if (!e.textContent.trim()) { const s = document.createElement('span'); s.className = 'sr-only'; s.textContent = 'Działania'; e.append(s); } });
  $$('button .x[role=button]').forEach(e => { set(e, 'aria-hidden', 'true'); const b = e.closest('button'); set(b, 'aria-keyshortcuts', 'Delete'); });
  let lv = 0; $$('.app .brand > span, .app h1, .app h2, .app h3, .app h4, .app h5').forEach(e => { if (!e.getClientRects().length) return; const own = /^H/.test(e.tagName) ? +e.tagName[1] : 1, l = Math.min(own, lv + 1); lv = l; if (/^H/.test(e.tagName)) set(e, 'aria-level', l === own ? null : l); });
  $$('dialog[open]').forEach(d => { let l = 1; $$('h2, h3, h4, h5', d).forEach(e => { const own = +e.tagName[1], n = Math.min(own, l + 1); l = n; set(e, 'aria-level', n === own ? null : n); }); });
  clearTimeout(scT); scT = setTimeout(scrolls, 120);
}

/* ---------- fokus po przerysowaniu wraca na ten sam element ---------- */
const keyOf = e => e.id ? '#' + CSS.escape(e.id) : Object.keys(e.dataset).filter(k => !k.startsWith('a11y') && k !== 'pushed').map(k => '[data-' + k.replace(/[A-Z]/g, c => '-' + c.toLowerCase()) + '="' + CSS.escape(e.dataset[k]) + '"]').join('');
let last = null, kbd = false; const mem = e => { if (!(e instanceof Element) || e === document.body) return; const k = keyOf(e), z = k ? $$(k) : []; last = { el: e, key: k, tag: e.tagName, n: z.indexOf(e), box: e.parentElement && e.parentElement.closest('[id]'), s: 'selectionStart' in e ? [e.selectionStart, e.selectionEnd] : null }; };
addEventListener('keydown', () => { kbd = true; }, true); addEventListener('pointerdown', () => { kbd = false; }, true);
document.addEventListener('focusin', e => mem(e.target)); for (const n of ['keyup', 'input']) document.addEventListener(n, e => { if (last && e.target === last.el) mem(e.target); });
function refocus() {
  if (!kbd || !last || last.el.isConnected && !last.el.disabled && last.el.getClientRects().length || document.activeElement && document.activeElement !== document.body) return;
  const z = last.key ? $$(last.key).filter(x => x.tagName === last.tag) : []; let e = z[Math.max(0, last.n)] || z[z.length - 1]; const s = last.s;
  if (!e || e.disabled || !e.getClientRects().length) e = last.box && last.box.isConnected && last.box.getClientRects().length && $$(FOC, last.box).find(x => x.getClientRects().length) || document.getElementById('main');
  if (!e) return; if (e.id === 'main' && !e.hasAttribute('tabindex')) e.tabIndex = -1; e.focus({ preventScroll: true }); if (s && last && e.setSelectionRange) try { e.setSelectionRange(...s); } catch (x) { /* pole bez zaznaczenia */ }
}

/* ---------- ogłoszenia: komunikaty, wynik testu, nowa lekcja ---------- */
const txt = q => { const e = $$(q).find(x => x.getClientRects().length); return e ? (e.innerText || e.textContent).replace(/\s+/g, ' ').trim() : ''; };
const SL = { toast: '.toast', wynik: '#pRes .rh, #pRes .res, #lesP .res, #bpan .res', stan: '#smsg, #runSt' }, old = {}; let les = '';
function tell() {
  const o = []; const l = txt('#lTitle, #crumb b'); if (l && l !== les) { if (les) o.push('Lekcja: ' + l + '. ' + txt('#lGoal, .goal').slice(0, 300)); les = l; document.title = l + ' – ' + app; for (const k in SL) old[k] = txt(SL[k]); }
  else for (const k in SL) { const t = txt(SL[k]); if (t !== old[k]) { old[k] = t; if (t && !o.some(x => x.includes(t))) o.push(t.slice(0, 400)); } }
  if (o.length) announce(o.join('. '));
}

let q = 0; const mo = new MutationObserver(l => { if (q || l.every(m => { const e = m.target.nodeType === 1 ? m.target : m.target.parentElement; return e && e.closest('#a11y-polite, #a11y-alert, #coords, #hov, #stTm, #cpos, #fps, #stat, #gut, #hl, [data-live]'); })) return; q = 1; queueMicrotask(() => { q = 0; try { fix(); refocus(); tell(); } catch (e) { console.warn('cappy-a11y', e); } mo.takeRecords(); }); });
mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class', 'aria-selected'] }); fix(); tell();

/* ---------- klawiatura ---------- */
document.addEventListener('keydown', e => {
  const t = e.target; if (!(t instanceof Element) || e.ctrlKey || e.altKey || e.metaKey) return;
  const tab = t.closest('[role=tab]');
  if (tab && /^(ArrowLeft|ArrowRight|Home|End)$/.test(e.key) && !e.defaultPrevented) { const l = $$('[role=tab]', tab.closest('[role=tablist]')), i = l.indexOf(tab), n = e.key === 'Home' ? 0 : e.key === 'End' ? l.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + l.length) % l.length; e.preventDefault(); e.stopPropagation(); const list = tab.closest('[role=tablist]'); l[n].focus(); l[n].click(); setTimeout(() => { const z = $$('[role=tab]', list.isConnected ? list : document); if (z[n] && document.activeElement !== z[n]) z[n].focus(); }); return; }
  if (e.key === 'Delete' && t.matches('button')) { const x = t.querySelector('.x[role=button]'); if (x) { e.preventDefault(); e.stopPropagation(); x.click(); } }
}, true);
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.skip-link')) { e.preventDefault(); const m = document.getElementById('main'); if (m) { if (!m.hasAttribute('tabindex')) m.tabIndex = -1; m.focus(); } } }, true);
})();
