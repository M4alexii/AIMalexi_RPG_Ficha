/* ═══════════════════════════════════════════════════════════════════════════
   AIMalexi RPG · js/tests/test-css-integrity.js
   Regressão (2026-12-07): um "*\/" dentro do comentário de cabeçalho de
   css/tokens.css fechava o comentário cedo e o navegador descartava o :root
   inteiro — os eixos de cor de PV/SAN/PM sumiram em todas as páginas desde jun/2026
   (barras do painel do Guardião transparentes).
   Carregado por runner.js (assert/assertEq/group globais).
   ═══════════════════════════════════════════════════════════════════════════ */

'use strict';

(function () {
  const fs = require('fs'), path = require('path');
  const dir = path.join(__dirname, '..', '..', 'css');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.css'));

  group('CSS — comentários não vazam para o código (todas as folhas)');
  files.forEach(function (f) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    let depth = 0, prelude = '', bad = null;
    for (let i = 0; i < src.length && !bad; i++) {
      const ch = src[i];
      if (ch === '{') { if (depth === 0 && /[À-ÿ]|[a-z]\.\s+[A-Z]/.test(prelude)) bad = prelude.trim().slice(0, 60); depth++; prelude = ''; }
      else if (ch === '}') { depth--; prelude = ''; if (depth < 0) bad = '"}" sobrando'; }
      else if (depth === 0) prelude += ch;
    }
    if (!bad && depth !== 0) bad = 'chaves desbalanceadas (' + depth + ')';
    if (!bad && /[À-ÿ]/.test(prelude)) bad = 'texto solto no fim: ' + prelude.trim().slice(0, 60);
    assert(!bad, f + ': sem texto de comentário vazado' + (bad ? ' → ' + bad : ''));
  });

  group('CSS — tokens.css entrega os eixos de cor de vitais');
  const tok = fs.readFileSync(path.join(dir, 'tokens.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const root = /:root\s*\{([^}]*)\}/.exec(tok);
  assert(!!root, ':root existe fora de comentário');
  ['--hp-full', '--hp-crit', '--san-full', '--mp-axis', '--dead'].forEach(function (v) {
    assert(root && root[1].indexOf(v + ':') >= 0, v + ' definido no :root');
  });
})();
