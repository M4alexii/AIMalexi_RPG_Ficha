#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════════════════════
   AIMalexi RPG · js/tests/runner.js
   Runner de testes — executável via Node.js sem dependências externas.

   Uso: node js/tests/runner.js
   Saída: . para aprovado, F para falha; relatório final com contagem.
   Exit code: 0 se tudo passou, 1 se algum falhou (CI-safe).

   Como funciona:
   - Define global.window = global para que os IIFEs do browser
     (window.CoC.rules = {}) funcionem em Node.js sem modificação.
   - Carrega os arquivos de fonte antes das suítes de teste.
   - assert() e assertEq() são globais — acessíveis em test-*.js sem import.
   ═══════════════════════════════════════════════════════════════════════════ */

'use strict';

// ── Shimming do ambiente browser ──────────────────────────────────────────
global.window    = global;
global.self      = global;   // dice.js usa self.crypto.getRandomValues
global.performance = global.performance || { now: () => Date.now() };

// ── Carregamento dos arquivos de fonte ────────────────────────────────────
const path = require('path');
const root = path.join(__dirname, '..', '..');

function load(rel) {
  require(path.join(root, rel));
}

// Ordem importa: CoCData antes das regras (calcDB lê window.CoCData em call time)
load('data/damage-bonus-table.js');
load('data/skills.js');        // window.CoCData.findSkill — usado por computeSkillProvenance
load('js/engine/coc7e-rules.js');
load('js/engine/dice.js');
// storage.js registra listeners de saída (beforeunload/pagehide/visibilitychange) no
// load. Stub temporário do ambiente browser só durante este require; removido em
// seguida para não ativar ramos DOM de outros módulos puros. Backend cai p/ "memory".
global.addEventListener = function () {};
global.document = { addEventListener: function () {}, visibilityState: 'visible' };
load('js/engine/storage.js');
delete global.document;
delete global.addEventListener;

// Core: signals → bus → store → schema → persist-middleware → safe-render → event-log → render-pipeline
load('js/core/signals.js');
load('js/core/bus.js');
load('js/core/store.js');
load('js/core/schema.js');
load('js/core/persist-middleware.js');
load('js/core/safe-render.js');
load('js/core/event-log.js');
load('js/core/event-ontology.js');
load('js/core/render-pipeline.js');
load('js/core/state-machine.js');
load('js/core/executor.js');
load('js/core/replay-consumer.js');
load('js/core/session-export.js');

// Views (somente o necessário para testes; DOM não é chamado no carregamento)
load('js/views/combat.js');

// Shared puro (sem DOM no carregamento)
load('js/shared/mini-md.js');

// Campaign — camada de persistência durável (lógica pura; Fase M)
load('js/campaign/campaign-persistence.js');
load('js/campaign/outbox-indexeddb.js');
load('js/campaign/supabase-persistence-adapter.js');
load('js/campaign/vitals-adjust.js');
load('js/campaign/roll-request.js');
load('js/core/actions.js');           // isSacred — usado por campaign-sync
load('js/campaign/campaign-sync.js');
load('js/keeper-dashboard-summary.js');
load('js/keeper-notebook-merge.js');   // caderno único do Guardião (junção Lore/Notas → Diário)

// ── Framework de assertions ───────────────────────────────────────────────
let _passed = 0, _failed = 0;
const _failures = [];

/** Asserta que `condition` é truthy. Marca F e registra `label` se falhar. */
global.assert = function assert(condition, label) {
  if (condition) {
    _passed++;
    process.stdout.write('.');
  } else {
    _failed++;
    _failures.push(label);
    process.stdout.write('F');
  }
};

/** Asserta igualdade estrita (===). Exibe expected/received no relatório. */
global.assertEq = function assertEq(actual, expected, label) {
  if (actual === expected) {
    _passed++;
    process.stdout.write('.');
  } else {
    _failed++;
    _failures.push(
      `${label}\n    esperado : ${JSON.stringify(expected)}` +
      `\n    recebido : ${JSON.stringify(actual)}`
    );
    process.stdout.write('F');
  }
};

/** Cabeçalho de grupo — imprime nome da seção de testes. */
global.group = function group(name) {
  process.stdout.write(`\n\n  ${name}\n  `);
};

// ── Execução das suítes ───────────────────────────────────────────────────
const t0 = Date.now();
load('js/tests/test-rules.js');
load('js/tests/test-store.js');
load('js/tests/test-dice.js');
load('js/tests/test-schema.js');
load('js/tests/test-data-integrity.js');
load('js/tests/test-storage-migrations.js');
load('js/tests/test-persist-middleware.js');
load('js/tests/test-error-boundary.js');
load('js/tests/test-combat.js');
load('js/tests/test-event-log.js');
load('js/tests/test-render-pipeline.js');
load('js/tests/test-event-ontology.js');
load('js/tests/test-state-machine.js');
load('js/tests/test-executor.js');
load('js/tests/test-replay.js');
load('js/tests/test-session-export.js');
load('js/tests/test-architecture.js');
load('js/tests/test-occupation.js');
load('js/tests/test-campaign-persistence.js');
load('js/tests/test-outbox.js');
load('js/tests/test-campaign-sync.js');
load('js/tests/test-keeper-dashboard.js');
load('js/tests/test-minimd.js');
load('js/tests/test-keeper-notebook-merge.js');
load('js/tests/test-coc7e-golden.js');
load('js/tests/test-xss-views.js');
load('js/tests/test-theme-contrast.js');
load('js/tests/test-storage-persistence.js');
load('js/tests/test-roll-policy.js');
load('js/tests/test-transport-fallback.js');
load('js/tests/test-css-integrity.js');
load('js/tests/test-vitals-adjust.js');
load('js/tests/test-roll-request.js');
const elapsed = Date.now() - t0;

// ── Relatório final ───────────────────────────────────────────────────────
const total = _passed + _failed;
const ok    = _failed === 0;

process.stdout.write('\n\n');
if (_failures.length) {
  process.stderr.write('FAILURES:\n');
  _failures.forEach(msg => process.stderr.write(`  ✗ ${msg}\n`));
  process.stdout.write('\n');
}
console.log(
  `${ok ? '✅' : '❌'}  ${_passed}/${total} passed` +
  (_failed > 0 ? ` · ${_failed} FAILED` : '') +
  `  (${elapsed}ms)`
);
process.exit(ok ? 0 : 1);
