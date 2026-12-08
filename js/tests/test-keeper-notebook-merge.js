/* ═══════════════════════════════════════════════════════════════════════════
   AIMalexi RPG · js/tests/test-keeper-notebook-merge.js
   Caderno único do Guardião: Lore (6 campos) e Notas Avançadas viram tópicos
   do Diário sem perder conteúdo. Carregado por runner.js.
   ═══════════════════════════════════════════════════════════════════════════ */

'use strict';

(function () {
  var M = window.CoC.keeperNotebookMerge;
  group('Caderno único do Guardião (Lore + Notas → Diário)');
  assert(!!M, 'keeperNotebookMerge carregado');
  if (!M) return;

  var n = 0;
  var env = { uuid: function () { return 'id-' + (++n); }, today: '2026-12-07' };

  // Nada salvo → nada muda
  var r0 = M.mergeLegacy([], null, null, env);
  assertEq(r0.added, 0, 'sem dados antigos, nada é adicionado');

  // Diário existente é preservado e não é mutado
  var diary = [{ id: 'd1', category: 'sessao', title: 'Sessão 1', content: 'abc', order: 0 }];
  var lore = { faccoes: 'Culto da Lua', misterios: '  ', pistas: 'Carta\nDiário rasgado', personagens: '', cronologia: null };
  var notes = {
    a: { id: 'a', title: 'Dr. Armitage', content: 'Bibliotecário', folder: 'NPCs/Arkham', tags: ['npc'], fields: { PV: '11' }, createdAt: '2026-06-02T10:00:00.000Z' },
    b: { id: 'b', title: 'Rascunho apagado', content: 'x', deletedAt: '2026-06-03T00:00:00.000Z', createdAt: '2026-06-01T00:00:00.000Z' },
    c: { id: 'c', title: 'Sessão 1', content: 'duplicada', createdAt: '2026-06-01T00:00:00.000Z' },
    d: { id: 'd', title: '', content: 'sem título', tags: [], createdAt: '2026-06-04T00:00:00.000Z' }
  };
  var r = M.mergeLegacy(diary, lore, notes, env);
  assertEq(diary.length, 1, 'não muta a lista original');
  assertEq(r.topics[0].id, 'd1', 'tópico existente continua primeiro e intacto');
  assertEq(r.fromLore, 2, 'Lore: só campos preenchidos viram tópicos (Facções, Pistas)');
  assertEq(r.fromNotes, 2, 'Notas: ignora apagada e título repetido');
  assertEq(r.added, 4, 'total adicionado');

  function byTitle(t) { return r.topics.filter(function (x) { return x.title === t; })[0]; }
  var pistas = byTitle('Lore — Pistas');
  assert(!!pistas, 'Lore de pistas vira tópico');
  assertEq(pistas.category, 'pista', 'categoria Pistas');
  assertEq(pistas.folder, 'Lore', 'pasta Lore');
  assertEq(pistas.content, 'Carta\nDiário rasgado', 'texto da Lore preservado byte a byte');

  var arm = byTitle('Dr. Armitage');
  assertEq(arm.category, 'npc', 'tag npc → categoria NPCs');
  assertEq(arm.folder, 'NPCs/Arkham', 'pasta da nota preservada');
  assertEq(arm.date, '2026-06-02', 'data de criação preservada');
  assert(arm.content.indexOf('PV: 11') === 0, 'campos customizados entram no texto');
  assert(arm.content.indexOf('Bibliotecário') > 0, 'conteúdo da nota preservado');
  assert(/Tags: #npc$/.test(arm.content), 'tags preservadas no texto');
  assert(!!byTitle('Nota sem título'), 'nota sem título recebe título padrão');
  assertEq(byTitle('Nota sem título').folder, 'Notas', 'nota sem pasta vai para "Notas"');
  assert(!byTitle('Rascunho apagado'), 'nota na lixeira não é trazida');
  assertEq(r.topics.filter(function (x) { return x.title === 'Sessão 1'; }).length, 1, 'título repetido não duplica');

  // Idempotência: rodar de novo sobre o resultado não adiciona nada
  var r2 = M.mergeLegacy(r.topics, lore, notes, env);
  assertEq(r2.added, 0, 'segunda passada não duplica');
  assertEq(r2.topics.length, r.topics.length, 'mesmo tamanho após segunda passada');

  // Mapa cobre os 6 campos da antiga aba Lore
  assertEq(Object.keys(M.LORE_MAP).length, 6, 'LORE_MAP cobre os 6 campos');
  // Backup: importar tópicos do Diário de um JSON exportado
  group('Diário no backup do Guardião (Exportar/Importar)');
  var base = [{ id: 'x1', category: 'pista', title: 'Carta', content: 'a', date: '2026-01-01', order: 0, images: ['blob1'] }];
  var inc = [
    { id: 'x1', title: 'Outro título, mesmo id', content: 'NÃO deve sobrescrever' },
    { id: 'y2', title: 'carta', content: 'mesmo título' },
    { id: 'z3', title: 'Mansão', category: 'local', folder: 'Ato 1', content: 'texto', date: '2026-02-03', order: 2, images: ['blobX'] },
    { title: 'Sem id', category: 'inexistente', content: 5, date: 'ontem' },
    null, 'lixo', { title: '   ' }
  ];
  var ji = M.mergeJournalImport(base, inc, env);
  assertEq(ji.added, 2, 'adiciona só tópicos novos');
  assertEq(ji.skipped, 5, 'ignora id/título repetidos e entradas inválidas');
  assertEq(ji.topics[0].content, 'a', 'tópico existente não é sobrescrito');
  assertEq(ji.topics[0].images.length, 1, 'imagens do tópico local preservadas');
  var mansao = ji.topics.filter(function (t) { return t.title === 'Mansão'; })[0];
  assertEq(mansao.folder, 'Ato 1', 'pasta importada');
  assertEq(mansao.date, '2026-02-03', 'data importada');
  assertEq(mansao.images.length, 0, 'referências de imagem de outro aparelho são descartadas');
  var semId = ji.topics.filter(function (t) { return t.title === 'Sem id'; })[0];
  assertEq(semId.category, 'observacao', 'categoria desconhecida → Observações');
  assertEq(semId.content, '5', 'conteúdo coerido para texto');
  assertEq(semId.date, '2026-12-07', 'data inválida → hoje');
  assert(!!semId.id, 'recebe id novo');
  assertEq(base.length, 1, 'não muta a lista original');
  assertEq(M.mergeJournalImport(ji.topics, inc, env).added, 0, 'reimportar o mesmo arquivo não duplica');
})();
