/* ═══════════════════════════════════════════════════════════════════════════
   AIMalexi RPG · js/tests/test-coc7e-golden.js
   Investigadores-ouro + vetores de limite das regras CoC 7e (auditoria 2026-12).

   Cobertura:
   - Harvey Walters (FOR 20, TAM 80, DES 55, idade 42, INT 85)
   - Brian (FOR 60 + TAM 70 = 130)
   - Dano Extra/Corpo nos limites exatos de cada faixa
   - PV, PM, MOV (incl. empates) e faixas etárias nas bordas
   - Classificação do d100 nos limites de Metade/Quinto, crítico e Desastre

   Carregado por runner.js, que expõe assert(), assertEq() e group() como globais.
   ═══════════════════════════════════════════════════════════════════════════ */

'use strict';

(function () {
  const R = window.CoC.rules;
  const D = window.CoC.dice;

  // ── Investigadores-ouro ────────────────────────────────────────────────────
  group('Investigadores-ouro — Harvey Walters e Brian');

  assertEq(R.calcMOV(20, 55, 80, 42), 6, 'Harvey: MOV 7 (FOR e DES < TAM) − 1 (40 anos) = 6');
  const harvey = R.calcDB(20, 80);
  assertEq(harvey.db, '0', 'Harvey: FOR+TAM 100 → Dano Extra nenhum');
  assertEq(harvey.build, 0, 'Harvey: Corpo 0');
  assertEq(R.calcPersonalInterestPoints(85), 170, 'Harvey: INT 85 → 170 pontos de Interesse Pessoal');

  const brian = R.calcDB(60, 70);
  assertEq(brian.db, '+1D4', 'Brian: FOR+TAM 130 → +1D4');
  assertEq(brian.build, 1, 'Brian: Corpo 1');

  // ── Dano Extra / Corpo nos limites ─────────────────────────────────────────
  group('Dano Extra/Corpo — limites exatos das faixas');

  [
    [64, '-2', -2], [65, '-1', -1], [84, '-1', -1], [85, '0', 0],
    [124, '0', 0], [125, '+1D4', 1], [164, '+1D4', 1], [165, '+1D6', 2],
    [204, '+1D6', 2], [205, '+2D6', 3],
  ].forEach(function (v) {
    const r = R.calcDB(v[0], 0);
    assertEq(r.db, v[1], 'FOR+TAM ' + v[0] + ' → Dano Extra ' + v[1]);
    assertEq(r.build, v[2], 'FOR+TAM ' + v[0] + ' → Corpo ' + v[2]);
  });

  // ── PV / PM / MOV ──────────────────────────────────────────────────────────
  group('PV, PM e MOV — arredondamento e empates');

  assertEq(R.calcHP(50, 59), 10, 'CON+TAM 109 → PV 10 (arredonda para baixo)');
  assertEq(R.calcMP(49), 9, 'POD 49 → PM 9');
  assertEq(R.calcMOV(50, 40, 50, 30), 8, 'FOR = TAM e DES < TAM → MOV 8');
  assertEq(R.calcMOV(50, 50, 50, 30), 8, 'FOR = DES = TAM → MOV 8');
  assertEq(R.calcMOV(40, 40, 50, 30), 7, 'FOR e DES < TAM → MOV 7');
  assertEq(R.calcMOV(60, 60, 50, 30), 9, 'FOR e DES > TAM → MOV 9');
  assertEq(R.calcMOV(60, 60, 50, 39), 9, '39 anos → sem redução de MOV');
  assertEq(R.calcMOV(60, 60, 50, 89), 4, '89 anos → MOV 9 − 5 = 4');

  // ── Faixas etárias nas bordas ──────────────────────────────────────────────
  group('Idade — bordas das faixas (15–19 / 20–39 / 40–49 / 50–59 / 80–89)');

  const a19 = R.calcAgeAdjustments(19), a20 = R.calcAgeAdjustments(20);
  const a39 = R.calcAgeAdjustments(39), a40 = R.calcAgeAdjustments(40);
  const a49 = R.calcAgeAdjustments(49), a50 = R.calcAgeAdjustments(50);
  const a89 = R.calcAgeAdjustments(89);
  assertEq(a19.eduReduction, 5, '19 anos: −5 EDU');
  assertEq(a19.luckRerolls, 1, '19 anos: rola Sorte duas vezes');
  assertEq(a20.eduImprovementChecks, 1, '20 anos: 1 teste de melhoria de EDU');
  assertEq(a39.physical.points, 0, '39 anos: sem redução física');
  assertEq(a40.physical.points, 5, '40 anos: −5 entre FOR/CON/DES');
  assertEq(a40.appReduction, 5, '40 anos: −5 APA');
  assertEq(a49.eduImprovementChecks, 2, '49 anos: 2 testes de EDU');
  assertEq(a50.appReduction, 10, '50 anos: −10 APA');
  assertEq(a89.physical.points, 80, '89 anos: −80 entre FOR/CON/DES');
  assertEq(a89.appReduction, 25, '89 anos: −25 APA');

  // ── d100: limites de Metade/Quinto, crítico e Desastre (teste Regular) ─────
  group('d100 — Metade/Quinto, crítico e Desastre no teste Regular');

  assertEq(D.classifyRoll(22, 45), 'hard', 'Perícia 45: 22 = Metade (Sólido)');
  assertEq(D.classifyRoll(9, 45), 'extreme', 'Perícia 45: 9 = Quinto (Extremo)');
  assertEq(D.classifyRoll(10, 45), 'hard', 'Perícia 45: 10 > Quinto → Sólido');
  assertEq(D.classifyRoll(1, 4), 'crit', 'Perícia 4: 01 é sempre crítico');
  assertEq(D.classifyRoll(96, 49), 'fumble', 'Perícia 49: 96 é Desastre');
  assertEq(D.classifyRoll(96, 50), 'fail', 'Perícia 50: 96 é só falha');
  assertEq(D.classifyRoll(100, 50), 'fumble', 'Perícia 50: 100 é Desastre');

  // ── Desastre pelo valor EXIGIDO (AUD-01) ───────────────────────────────────
  // Regra: o Desastre usa o valor necessário para o sucesso. Num teste Difícil
  // ou Extremo esse valor cai (Metade/Quinto) e a faixa 96–100 passa a valer.
  group('Desastre pelo valor exigido — testes Difícil/Extremo (AUD-01)');

  assertEq(D.gradeRoll(97, 60, 'hard').level, 'fumble', 'Perícia 60, Difícil (alvo 30): 97 é Desastre');
  assertEq(D.gradeRoll(96, 80, 'extreme').level, 'fumble', 'Perícia 80, Extremo (alvo 16): 96 é Desastre');
  assertEq(D.gradeRoll(99, 99, 'hard').level, 'fumble', 'Perícia 99, Difícil (alvo 49): 99 é Desastre');
  assert(D.gradeRoll(96, 100, 'hard').level !== 'fumble', 'Perícia 100, Difícil (alvo 50): 96 não é Desastre');
  assertEq(D.gradeRoll(100, 100, 'hard').level, 'fumble', 'Perícia 100, Difícil (alvo 50): 100 é Desastre');
  assertEq(D.gradeRoll(97, 60, 'regular').level, 'fail', 'Perícia 60, Regular: 97 continua só falha');
  assertEq(D.gradeRoll(1, 60, 'extreme').level, 'crit', '01 é crítico em qualquer dificuldade');
  assertEq(D.gradeRoll(97, 60, 'hard').met, false, 'Desastre nunca satisfaz a dificuldade');
})();
