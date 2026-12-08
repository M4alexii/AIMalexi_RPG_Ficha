/* ═══════════════════════════════════════════════════════════════════════════
   AIMalexi RPG · js/tests/test-xss-views.js
   Regressão de XSS nas views que montam HTML com dados da ficha (V-01/V-03).

   Uma ficha importada por JSON (ou sincronizada) é dado NÃO confiável. Campos
   livres como ícone de arma/item, tiros por rodada e vitais não podem chegar
   crus ao innerHTML.

   Usa um DOM falso mínimo (sem dependências): os elementos só guardam a string
   de innerHTML, que é inspecionada pelas asserções.

   Carregado por runner.js, que expõe assert(), assertEq() e group() como globais.
   ═══════════════════════════════════════════════════════════════════════════ */

'use strict';

(function () {
  const path = require('path');
  const ROOT = path.join(__dirname, '..', '..');

  const PAYLOAD = '<img src=x onerror="window.__xss=1">';

  // ── DOM falso mínimo ───────────────────────────────────────────────────────
  function fakeEl(id) {
    return {
      id: id, innerHTML: '', hidden: false, textContent: '', parentElement: null,
      classList: { add: function () {}, remove: function () {} },
      style: {}, children: [],
      closest: function () { return null; },
      setAttribute: function () {}, addEventListener: function () {},
      appendChild: function (c) { this.children.push(c); return c; },
      querySelector: function () { return null; },
    };
  }
  const els = {};
  const fakeDocument = {
    body: fakeEl('body'),
    getElementById: function (id) { return els[id] || (els[id] = fakeEl(id)); },
    querySelector: function (sel) { return sel.charAt(0) === '#' ? fakeDocument.getElementById(sel.slice(1)) : null; },
    querySelectorAll: function () { return []; },
    createElement: function (tag) { return fakeEl(tag); },
    addEventListener: function () {},
  };

  const evilChar = {
    investigator: { name: 'Teste' },
    attributes: { Sorte: { value: PAYLOAD } },
    derived: {
      PV:  { value: PAYLOAD, current: PAYLOAD },
      SAN: { value: 50, current: PAYLOAD, max: PAYLOAD },
      PM:  { value: PAYLOAD, current: PAYLOAD },
    },
    status: {},
    skills: {},
    weapons: [{ id: 'w1', name: 'Faca', icon: PAYLOAD, skill: 'Lutar (Briga)', damage: '1D4', ammo: 1, ammoMax: 6, shots: PAYLOAD }],
    bodySlots: { cabeca: { name: 'Chapéu', icon: PAYLOAD } },
  };
  const fakeStore = { getState: function () { return { character: evilChar }; } };

  function hasRawPayload(html) { return /<img\b/i.test(html); }

  const savedDoc = global.document;
  const savedStore = window.CoC.store;
  global.document = fakeDocument;
  window.CoC.store = fakeStore;
  try {
    // dashboard.js não é carregado pelo runner (depende de DOM no render)
    require(path.join(ROOT, 'js/views/dashboard.js'));

    group('XSS — dashboard (V-01: ícones e vitais da ficha importada)');
    window.CoC.views.dashboard.render();
    const dash = fakeDocument.getElementById('exec-dashboard').innerHTML;
    assert(dash.length > 0, 'dashboard renderizou');
    assert(!hasRawPayload(dash), 'dashboard: ícone de arma/item e vitais saem escapados');
    assert(!hasRawPayload(fakeDocument.getElementById('iab-vitals').innerHTML), 'app-bar: vitais saem escapados');
    assert(!hasRawPayload(fakeDocument.getElementById('mobile-vitals-strip').innerHTML), 'faixa móvel: vitais saem escapados');

    group('XSS — arsenal (V-03: tiros por rodada)');
    window.CoC.views.combat.init(fakeStore);
    window.CoC.views.combat.render();
    const list = fakeDocument.getElementById('weapons-list');
    const cardsHtml = list.children.map(function (c) { return c.innerHTML; }).join('');
    assert(cardsHtml.length > 0, 'arsenal renderizou o card da arma');
    assert(!hasRawPayload(cardsHtml), 'card da arma: tiros/rodada sai escapado');

    group('Combate — ataque desarmado sempre disponível (J10)');
    assert(list.children.length === 2, 'arsenal lista Desarmado + a arma cadastrada');
    const first = list.children[0].innerHTML;
    assert(/Desarmado/.test(first) && /1D3\+DB/.test(first), 'primeiro card é Desarmado 1D3+DB');
    assert(/data-weapon-attack="__unarmed__"/.test(first), 'Desarmado tem botão Atacar');
    assert(!/data-weapon-edit|data-weapon-del/.test(first), 'Desarmado não pode ser editado nem removido');
    assert(evilChar.weapons.length === 1, 'Desarmado não é gravado em c.weapons');
    evilChar.weapons.push({ id: 'w2', name: 'Soco inglês', damage: '1D3+DB', skill: 'Lutar (Briga)' });
    list.children = [];   // o DOM falso não limpa filhos via innerHTML = ''
    window.CoC.views.combat.render();
    assert(list.children.length === 2 && !/__unarmed__/.test(list.children[0].innerHTML),
      'arma de briga cadastrada pelo jogador substitui o card Desarmado');
    evilChar.weapons.pop();
  } finally {
    global.document = savedDoc;
    window.CoC.store = savedStore;
  }
})();
