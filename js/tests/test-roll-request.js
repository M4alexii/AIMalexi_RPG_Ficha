/* ═══════════════════════════════════════════════════════════════════════════
   AIMalexi RPG · js/tests/test-roll-request.js
   G1: pedido de teste do Guardião → jogador (KEEPER_ROLL_REQUEST).
   Carregado por runner.js.
   ═══════════════════════════════════════════════════════════════════════════ */

'use strict';

(function () {
  const RR = window.CoC.campaign && window.CoC.campaign.rollRequest;
  const ont = window.CoC.campaign && window.CoC.campaign.ontology;
  group('Pedido de teste do Guardião (KEEPER_ROLL_REQUEST)');
  assert(!!RR, 'rollRequest carregado');
  if (!RR) return;

  // build: validação e normalização
  assertEq(RR.build({ target: 'p1', skill: '' }), null, 'sem teste → null');
  assertEq(RR.build({ target: '', skill: 'Encontrar' }), null, 'sem alvo → null');
  const r = RR.build({ target: 'p1', skill: ' Furtividade ', difficulty: 'hard', bp: 'bonus', note: 'no escuro' });
  assertEq(r.skill, 'Furtividade', 'apara espaços do nome');
  assertEq(r.difficulty, 'hard', 'dificuldade preservada');
  assertEq(r.bp, 'bonus', 'bônus preservado');
  assertEq(r.targetPeerId, 'p1', 'alvo preservado');
  assert(typeof r.requestId === 'string' && r.requestId.length > 4, 'gera requestId');
  assertEq(RR.build({ target: 'p1', skill: 'Escutar', difficulty: 'impossivel' }).difficulty, 'regular', 'dificuldade inválida → regular');
  assertEq(RR.build({ target: 'p1', skill: 'Escutar', bp: 'x' }).bp, null, 'bp inválido → nenhum');
  const san = RR.build({ target: '*', skill: 'Sanidade', difficulty: 'extreme', bp: 'penalty' });
  assertEq(san.difficulty, 'regular', 'Sanidade não tem dificuldade (7e)');
  assertEq(san.bp, null, 'Sanidade não tem bônus/penalidade');

  // destinatário
  const ev = Object.assign({ type: 'KEEPER_ROLL_REQUEST' }, r);
  assert(RR.isForMe(ev, 'p1'), 'pedido individual chega ao alvo');
  assert(!RR.isForMe(ev, 'p2'), 'pedido individual não chega a outro jogador');
  assert(RR.isForMe(Object.assign({}, ev, { targetPeerId: '*' }), 'p2'), "'*' chega a todos");
  assert(!RR.isForMe(Object.assign({}, ev, { type: 'CHAT_MESSAGE' }), 'p1'), 'outro tipo de evento é ignorado');

  // resolução do tipo de rolagem
  assertEq(RR.resolve('Sanidade').kind, 'san', 'Sanidade → teste de SAN');
  assertEq(RR.resolve('SAN').kind, 'san', 'SAN → teste de SAN');
  assertEq(RR.resolve('pod').code, 'POD', 'característica (minúscula) → código');
  assertEq(RR.resolve('Sorte').kind, 'attribute', 'Sorte → atributo');
  assertEq(RR.resolve('Encontrar').kind, 'skill', 'perícia → skill');

  // rótulo e opções
  assertEq(RR.label(r), 'Furtividade (Difícil, +1 bônus)', 'rótulo com dificuldade e bônus');
  assertEq(RR.label(RR.build({ target: 'p1', skill: 'Escutar' })), 'Escutar', 'rótulo simples');
  const opts = RR.options([{ name: 'Encontrar' }, { name: 'Escutar' }, { name: 'Encontrar' }]);
  assertEq(opts[0], 'Sanidade', 'Sanidade primeiro nas opções');
  assertEq(opts.filter(function (n) { return n === 'Encontrar'; }).length, 1, 'opções sem duplicata');

  // ontologia de campanha
  if (ont && ont.validate) {
    assert(ont.validate('KEEPER_ROLL_REQUEST', r).ok, 'payload válido na ontologia de campanha');
    assert(!ont.validate('KEEPER_ROLL_REQUEST', { targetPeerId: 'p1' }).ok, 'payload incompleto é rejeitado');
  }
})();
