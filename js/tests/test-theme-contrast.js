/* ═══════════════════════════════════════════════════════════════════════════
   AIMalexi RPG · js/tests/test-theme-contrast.js
   Piso de contraste WCAG AA (4.5:1) dos tokens de TEXTO em todos os temas (AUD-03).

   Lê css/theme.css, resolve os tokens de cada tema (o primeiro :root é o tema
   padrão "arkham"; body[data-theme="x"] sobrescreve) e mede o contraste de
   --ink, --ink-dim, --ink-faded, --err e --fail contra os quatro fundos
   (--bg-deep, --bg-mid, --bg-card, --bg-card-hi).

   Carregado por runner.js, que expõe assert(), assertEq() e group() como globais.
   ═══════════════════════════════════════════════════════════════════════════ */

'use strict';

(function () {
  const fs = require('fs');
  const path = require('path');
  const css = fs.readFileSync(path.join(__dirname, '..', '..', 'css', 'theme.css'), 'utf8');

  const THEMES = ['classico', 'lovecraft', 'cosmic', 'arquivo', 'miskatonic', 'sepia',
                  'obsidian', 'eldritch', 'noir', 'hospital', 'agencia'];
  const TEXT = ['--ink', '--ink-dim', '--ink-faded', '--err', '--fail'];
  const BGS = ['--bg-deep', '--bg-mid', '--bg-card', '--bg-card-hi'];

  function blockAt(start) {
    const i = css.indexOf('{', start);
    let depth = 0;
    for (let j = i; j < css.length; j++) {
      if (css[j] === '{') depth++;
      else if (css[j] === '}' && --depth === 0) return css.slice(i + 1, j);
    }
    return '';
  }
  function vars(block) {
    const out = {};
    const re = /(--[\w-]+)\s*:\s*([^;]+);/g;
    let m;
    while ((m = re.exec(block))) out[m[1]] = m[2].trim();
    return out;
  }
  function hexToRgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    return [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16); });
  }
  function lum(rgb) {
    return rgb.map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); })
              .reduce(function (a, x, i) { return a + x * [0.2126, 0.7152, 0.0722][i]; }, 0);
  }
  function ratio(a, b) {
    const l1 = lum(hexToRgb(a)), l2 = lum(hexToRgb(b));
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  const base = vars(blockAt(css.indexOf(':root {')));
  const themes = { arkham: base };
  THEMES.forEach(function (t) {
    const at = css.indexOf('body[data-theme="' + t + '"] {');
    themes[t] = Object.assign({}, base, at >= 0 ? vars(blockAt(at)) : {});
  });

  group('Contraste AA dos tokens de texto — 12 temas × 4 fundos (AUD-03)');
  Object.keys(themes).forEach(function (t) {
    const v = themes[t];
    TEXT.forEach(function (k) {
      const fg = v[k];
      const ok = /^#[0-9a-f]{3,6}$/i.test(fg || '');
      assert(ok, t + ': ' + k + ' é cor hex resolvível (' + fg + ')');
      if (!ok) return;
      const worst = Math.min.apply(null, BGS.map(function (b) { return ratio(fg, v[b]); }));
      assert(worst >= 4.5, t + ': ' + k + ' ' + fg + ' ≥ 4.5:1 no pior fundo (medido ' + worst.toFixed(2) + ')');
    });
  });
})();
