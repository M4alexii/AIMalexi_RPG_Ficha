/* ═══════════════════════════════════════════════════════════════════════════
   AIMalexi RPG · js/tests/test-vitals-adjust.js
   Fase B: o Guardião escolhe o valor de dano/SAN (antes era 1D6/1D8 aleatório)
   e pode curar/recuperar SAN. Carregado por runner.js.
   ═══════════════════════════════════════════════════════════════════════════ */

'use strict';

(function () {
  const VA = window.CoC.campaign && window.CoC.campaign.vitalsAdjust;
  group('Ajuste de vitais do Guardião — valor escolhido (Fase B)');
  assert(!!VA, 'vitalsAdjust carregado');
  if (!VA) return;
  const roll = window.CoC.dice.rollNotation;

  assertEq(VA.resolveAmount('3', roll).amount, 3, 'número direto');
  assertEq(VA.resolveAmount(' 12 ', roll).amount, 12, 'aceita espaços');
  assertEq(VA.resolveAmount('0', roll), null, '0 é inválido');
  assertEq(VA.resolveAmount('', roll), null, 'vazio é inválido');
  assertEq(VA.resolveAmount('abc', roll), null, 'texto é inválido');
  assertEq(VA.resolveAmount('1D6; alert(1)', roll), null, 'lixo após notação é inválido');
  assertEq(VA.resolveAmount('9999', roll), null, 'mais de 3 dígitos é inválido');
  let ok = true;
  for (let i = 0; i < 200; i++) {
    const r = VA.resolveAmount('1D6', roll);
    if (!r || !r.rolled || r.amount < 1 || r.amount > 6) ok = false;
  }
  assert(ok, '1D6 rola entre 1 e 6 (200 rolagens)');
  ok = true;
  for (let i = 0; i < 100; i++) { const r = VA.resolveAmount('1d10+1', roll); if (!r || r.amount < 2 || r.amount > 11) ok = false; }
  assert(ok, '1d10+1 (minúsculo) rola entre 2 e 11');
  assertEq(VA.resolveAmount('1D6', null), null, 'sem motor de dados, notação não resolve');

  group('Ajuste de vitais — prévia no painel e limites');
  const s = { hp: 8, hpMax: 11, san: 50, sanMax: 99 };
  assertEq(VA.applyToStatus(s, 'dano', 3).hp, 5, 'dano reduz PV');
  assertEq(VA.applyToStatus(s, 'dano', 30).hp, 0, 'PV não fica negativo');
  assertEq(VA.applyToStatus(s, 'cura', 10).hp, 11, 'cura não passa do máximo');
  assertEq(VA.applyToStatus(s, 'san', 7).san, 43, 'perda de SAN');
  assertEq(VA.applyToStatus(s, 'san+', 80).san, 99, 'recuperar SAN limitado ao máximo');
  assertEq(s.hp, 8, 'não muta o status original');
  assertEq(VA.applyToStatus(s, 'xyz', 3).hp, 8, 'tipo desconhecido não altera');

  assert(!VA.canAdjust({ hp: 0, hpMax: 0 }, 'dano'), 'ficha vazia não recebe ajuste');
  assert(!VA.canAdjust({ hp: 0, hpMax: 11 }, 'dano'), 'PV 0: não recebe mais dano');
  assert(VA.canAdjust({ hp: 0, hpMax: 11 }, 'cura'), 'PV 0: pode receber cura');
  assert(VA.canAdjust(s, 'san'), 'vivo recebe perda de SAN');

  assertEq(VA.describe('dano', 3, 'Ruth'), 'Ruth perdeu 3 PV', 'frase de dano');
  assertEq(VA.describe('san+', 2, 'você'), 'você recuperou 2 SAN', 'frase de recuperar SAN');
  ['dano', 'cura', 'san', 'san+'].forEach(k => assert(VA.isKind(k), k + ' é um tipo válido'));
  assert(!VA.isKind('x'), 'tipo inválido rejeitado');
})();
