/* ═══════════════════════════════════════════════════════════════════════════
   AIMalexi RPG · js/tests/test-roll-policy.js
   Política pós-rolagem no engine (AUD-05/AUD-06): Forçar, Gastar Sorte e
   marcação de evolução, conforme as regras da 7e.

   Carregado por runner.js, que expõe assert(), assertEq() e group() como globais.
   ═══════════════════════════════════════════════════════════════════════════ */

'use strict';

(function () {
  const R = window.CoC.rules;
  const has = typeof R.postRollOptions === 'function' && typeof R.shouldMarkImprovement === 'function';

  group('Política pós-rolagem — Forçar e Gastar Sorte (AUD-06)');
  assert(has, 'engine expõe postRollOptions e shouldMarkImprovement');
  if (!has) return;

  const fail = function (o) {
    return Object.assign({ kind: 'skill', skillRaw: 'Encontrar', d100: 60, target: 50, level: 'fail', met: false, pushed: false }, o || {});
  };

  let o = R.postRollOptions(fail(), 60);
  assert(o.canPush, 'falha comum em perícia: pode Forçar');
  assert(o.canSpendLuck, 'falha comum com Sorte suficiente: pode Gastar Sorte');
  assertEq(o.luckCost, 10, 'custo de Sorte = rolagem − alvo');

  assert(!R.postRollOptions(fail({ level: 'fumble', d100: 99 }), 99).canPush, 'Desastre não se força');
  assert(!R.postRollOptions(fail({ level: 'fumble', d100: 99 }), 99).canSpendLuck, 'Desastre não aceita Sorte');
  assert(!R.postRollOptions(fail({ skillRaw: 'Lutar (Briga)' }), 60).canPush, 'Lutar (Briga) é combate: não se força');
  assert(!R.postRollOptions(fail({ skillRaw: 'Armas de Fogo (Pistolas)' }), 60).canPush, 'Armas de Fogo: não se força');
  assert(!R.postRollOptions(fail({ skillRaw: 'Esquivar' }), 60).canPush, 'Esquivar: não se força');
  assert(!R.postRollOptions(fail({ kind: 'attribute', skillRaw: 'Sorte' }), 60).canSpendLuck, 'rolagem de Sorte não aceita gastar Sorte');
  assert(!R.postRollOptions(fail({ kind: 'san-check', skillRaw: undefined }), 60).canSpendLuck, 'teste de SAN não aceita gastar Sorte');
  assert(!R.postRollOptions(fail({ pushed: true }), 60).canPush, 'rolagem já forçada não se força de novo');
  assert(!R.postRollOptions(fail({ pushed: true }), 60).canSpendLuck, 'rolagem forçada não aceita Sorte');
  assert(!R.postRollOptions(fail(), 5).canSpendLuck, 'Sorte insuficiente: não oferece');
  assert(!R.postRollOptions(fail({ level: 'regular', met: true, d100: 40 }), 60).canPush, 'sucesso: nada a oferecer');

  group('Política pós-rolagem — marca de evolução (AUD-05)');
  assert(R.shouldMarkImprovement({ level: 'regular', met: true }, 'Encontrar'), 'sucesso na dificuldade pedida marca');
  assert(!R.shouldMarkImprovement({ level: 'regular', met: false }, 'Encontrar'), 'Regular num teste Difícil (falhou) não marca');
  assert(!R.shouldMarkImprovement({ level: 'fail', met: false }, 'Encontrar'), 'falha não marca');
  assert(!R.shouldMarkImprovement({ level: 'crit', met: true }, 'Mythos de Cthulhu'), 'Mythos de Cthulhu não evolui por uso');
  assert(!R.shouldMarkImprovement({ level: 'regular', met: true }, 'Nível de Crédito'), 'Nível de Crédito não evolui por uso');
})();
