/* ═══════════════════════════════════════════════════════════════════════════
   AIMalexi RPG · js/campaign/roll-request.js
   Pedido de teste do Guardião → jogador (KEEPER_ROLL_REQUEST).

   O Guardião escolhe o teste (perícia, característica, Sorte ou Sanidade), a
   dificuldade e, opcionalmente, dado de bônus/penalidade; o celular do jogador
   mostra "O Guardião pede: Furtividade (Difícil) [Rolar]". O resultado volta
   pelo caminho que já existe (ROLL_SKILL / ROLL_ATTRIBUTE → EXECUTION_TRACE →
   timeline do Guardião). Este módulo é PURO (sem DOM): monta, valida e resolve
   o pedido; keeper-dashboard.js e player-sync.js só desenham e despacham.

   API: window.CoC.campaign.rollRequest = {
     TARGET_ALL, DIFFICULTIES, ATTRIBUTES,
     build(opts)            → payload | null
     isForMe(ev, peerId)    → boolean
     resolve(name)          → { kind: 'skill'|'attribute'|'san', name, code? }
     label(req)             → "Furtividade (Difícil, +1 bônus)"
     options(skillCatalog)  → lista de nomes para o seletor do Guardião
   }
   ═══════════════════════════════════════════════════════════════════════════ */

window.CoC = window.CoC || {};
window.CoC.campaign = window.CoC.campaign || {};

(function () {
  'use strict';

  var TARGET_ALL = '*';
  var DIFFICULTIES = { regular: 'Regular', hard: 'Difícil', extreme: 'Extremo' };
  var BP = { bonus: '+1 bônus', penalty: '+1 penalidade' };

  // Características que o jogador rola como teste de atributo (rolls.rollAttribute).
  // Rótulo exibido → código guardado na ficha.
  var ATTRIBUTES = [
    { label: 'FOR', code: 'FOR' }, { label: 'CON', code: 'CON' },
    { label: 'TAM', code: 'TAM' }, { label: 'DES', code: 'DES' },
    { label: 'APA', code: 'APA' }, { label: 'INT', code: 'INT' },
    { label: 'POD', code: 'POD' }, { label: 'EDU', code: 'EDU' },
    { label: 'Sorte', code: 'Sorte' },
  ];
  var SAN_LABEL = 'Sanidade';

  function _uuid() {
    var c = (typeof crypto !== 'undefined') ? crypto : null;
    if (c && c.randomUUID) return c.randomUUID();
    if (c && c.getRandomValues) {
      var b = new Uint8Array(12); c.getRandomValues(b);
      return 'rq-' + Array.prototype.map.call(b, function (x) { return x.toString(16).padStart(2, '0'); }).join('');
    }
    return 'rq-' + Date.now().toString(36);
  }

  /**
   * Monta o payload do pedido. Devolve null se faltar o teste ou o alvo.
   * @param {{target:string, skill:string, difficulty?:string, bp?:string, note?:string}} o
   */
  function build(o) {
    o = o || {};
    var skill = String(o.skill || '').trim();
    var target = String(o.target || '').trim();
    if (!skill || !target) return null;
    var difficulty = Object.prototype.hasOwnProperty.call(DIFFICULTIES, o.difficulty) ? o.difficulty : 'regular';
    var bp = Object.prototype.hasOwnProperty.call(BP, o.bp) ? o.bp : null;
    // Teste de Sanidade não tem graus de dificuldade nem bônus (regra 7e).
    if (resolve(skill).kind === 'san') { difficulty = 'regular'; bp = null; }
    var note = String(o.note || '').trim().slice(0, 140);
    return {
      targetPeerId: target,
      skill: skill.slice(0, 80),
      difficulty: difficulty,
      bp: bp,
      note: note,
      requestId: o.requestId || _uuid(),
    };
  }

  function isForMe(ev, peerId) {
    if (!ev || ev.type !== 'KEEPER_ROLL_REQUEST') return false;
    return ev.targetPeerId === TARGET_ALL || (!!peerId && ev.targetPeerId === peerId);
  }

  /** Descobre que tipo de rolagem o nome pede. */
  function resolve(name) {
    var n = String(name || '').trim();
    var low = n.toLowerCase();
    if (low === 'sanidade' || low === 'san' || low === 'teste de sanidade') return { kind: 'san', name: SAN_LABEL };
    for (var i = 0; i < ATTRIBUTES.length; i++) {
      var a = ATTRIBUTES[i];
      if (low === a.label.toLowerCase() || low === a.code.toLowerCase()) return { kind: 'attribute', name: a.label, code: a.code };
    }
    if (low === 'luck') return { kind: 'attribute', name: 'Sorte', code: 'Sorte' };
    return { kind: 'skill', name: n };
  }

  function label(req) {
    if (!req) return '';
    var parts = [];
    if (req.difficulty && req.difficulty !== 'regular') parts.push(DIFFICULTIES[req.difficulty]);
    if (req.bp && BP[req.bp]) parts.push(BP[req.bp]);
    return req.skill + (parts.length ? ' (' + parts.join(', ') + ')' : '');
  }

  /** Nomes oferecidos no seletor: Sanidade, características e o catálogo de perícias. */
  function options(skillCatalog) {
    var out = [SAN_LABEL];
    ATTRIBUTES.forEach(function (a) { out.push(a.label); });
    (Array.isArray(skillCatalog) ? skillCatalog : []).forEach(function (s) {
      var n = s && (s.name || s);
      if (n && out.indexOf(n) < 0) out.push(String(n));
    });
    return out;
  }

  window.CoC.campaign.rollRequest = Object.freeze({
    TARGET_ALL: TARGET_ALL,
    DIFFICULTIES: DIFFICULTIES,
    ATTRIBUTES: ATTRIBUTES,
    build: build,
    isForMe: isForMe,
    resolve: resolve,
    label: label,
    options: options,
  });
})();
