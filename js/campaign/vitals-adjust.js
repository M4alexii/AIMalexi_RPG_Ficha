/* ═══════════════════════════════════════════════════════════════════════════
   AIMalexi RPG · js/campaign/vitals-adjust.js
   Fase B (2026-12-07) — ajuste de vitais pelo Guardião, PURO e testado.

   Antes: o botão "Dano" do painel rolava 1D6 e "Perda SAN" rolava 1D8 por
   conta própria, ignorando o que aconteceu na mesa (arma, criatura, 1/1D6...).
   Agora o Guardião escolhe o VALOR (chip 1–6, número ou notação "1D6+1") e
   também pode CURAR e RECUPERAR SAN.

   Tipos (campo `kind` do KEEPER_VITALS_ADJUST):
     'dano'  → APPLY_DAMAGE     'cura' → HEAL_DAMAGE
     'san'   → LOSE_SANITY      'san+' → RECOVER_SANITY
   'dano' e 'san' são os tipos antigos (fichas antigas continuam entendendo).

   A ficha do jogador é a autoridade do número final (armadura, limites): o
   painel só faz uma prévia otimista e é corrigido pelo próximo
   INVESTIGATOR_STATUS.

   Expõe: window.CoC.campaign.vitalsAdjust
   ═══════════════════════════════════════════════════════════════════════════ */

window.CoC = window.CoC || {};
window.CoC.campaign = window.CoC.campaign || {};

(function () {
  'use strict';

  var KINDS = {
    dano:   { stat: 'hp',  sign: -1, action: 'APPLY_DAMAGE',   label: 'Dano',          unit: 'PV'  },
    cura:   { stat: 'hp',  sign:  1, action: 'HEAL_DAMAGE',    label: 'Cura',          unit: 'PV'  },
    san:    { stat: 'san', sign: -1, action: 'LOSE_SANITY',    label: 'Perda de SAN',  unit: 'SAN' },
    'san+': { stat: 'san', sign:  1, action: 'RECOVER_SANITY', label: 'Recuperar SAN', unit: 'SAN' },
  };

  var NOTATION_RE = /^\s*\d{0,2}\s*[dD]\s*\d{1,3}(\s*[+-]\s*\d{1,3})?\s*$/;
  var MAX_AMOUNT = 200;

  /**
   * Texto do Guardião → quantidade inteira positiva.
   * "3" → 3 · "1D6+1" → rola com rollNotation (dice.js, crypto) · vazio/0/inválido → null.
   * @returns {{ amount:number, rolled:boolean, expr:string } | null}
   */
  function resolveAmount(text, rollNotation) {
    var t = String(text == null ? '' : text).trim();
    if (!t) return null;
    if (/^\d{1,3}$/.test(t)) {
      var n = parseInt(t, 10);
      return n > 0 ? { amount: Math.min(n, MAX_AMOUNT), rolled: false, expr: t } : null;
    }
    if (NOTATION_RE.test(t) && typeof rollNotation === 'function') {
      var expr = t.replace(/\s+/g, '').toUpperCase();
      var r;
      try { r = rollNotation(expr); } catch (e) { return null; }
      var total = Math.round(Number(r && r.total));
      if (!isFinite(total)) return null;
      // 1D3-2 pode dar ≤0: em CoC o mínimo de uma perda rolada é 0 (nada acontece)
      return total > 0 ? { amount: Math.min(total, MAX_AMOUNT), rolled: true, expr: expr } : { amount: 0, rolled: true, expr: expr };
    }
    return null;
  }

  /** Prévia otimista no painel: novo status com o stat ajustado e limitado. */
  function applyToStatus(status, kind, amount) {
    var k = KINDS[kind];
    var s = Object.assign({}, status || {});
    if (!k || !(amount > 0)) return s;
    var cur = Number(s[k.stat]) || 0;
    var max = Number(s[k.stat + 'Max']);
    var next = cur + k.sign * amount;
    if (next < 0) next = 0;
    if (isFinite(max) && max > 0 && next > max) next = max;
    s[k.stat] = next;
    return s;
  }

  /** O investigador pode receber ajustes? (ficha preenchida e, para dano/SAN, vivo) */
  function canAdjust(status, kind) {
    var s = status || {};
    if (!(Number(s.hpMax) > 0)) return false;          // ficha vazia
    if (kind === 'cura') return true;                  // cura pode trazer de volta a PV>0
    return (Number(s.hp) || 0) > 0;
  }

  /** Frase curta para toast/timeline. */
  function describe(kind, amount, who) {
    var k = KINDS[kind];
    if (!k) return '';
    var verb = { dano: 'perdeu', cura: 'recuperou', san: 'perdeu', 'san+': 'recuperou' }[kind];
    return (who ? who + ' ' : '') + verb + ' ' + amount + ' ' + k.unit;
  }

  function isKind(kind) { return Object.prototype.hasOwnProperty.call(KINDS, kind); }

  window.CoC.campaign.vitalsAdjust = Object.freeze({
    KINDS: KINDS,
    resolveAmount: resolveAmount,
    applyToStatus: applyToStatus,
    canAdjust: canAdjust,
    describe: describe,
    isKind: isKind,
  });
})();
