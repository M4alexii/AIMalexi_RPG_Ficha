/* ═══════════════════════════════════════════════════════════════════════════
   AIMalexi RPG · js/keeper-notebook-merge.js
   Caderno único do Guardião: junta Lore (6 campos) e Notas Avançadas no Diário.

   Antes havia três lugares para anotar a mesma coisa (aba Lore, aba Diário,
   aba Notas Avançadas). O Diário — tópicos com categoria, pasta, markdown,
   [[ligações]], backlinks e imagens — vira o caderno único. Esta função PURA
   converte o que já estava salvo nos outros dois em tópicos do Diário.

   Segurança dos dados:
   - Não apaga nada: as chaves antigas (keeper-lore, keeper-notes-v1) ficam
     intactas no localStorage; só deixam de ser exibidas.
   - Idempotente: o chamador grava uma flag; além disso, um tópico com o mesmo
     título já existente não é duplicado.
   - Notas apagadas (lixeira) não são trazidas; tags viram uma linha no texto.

   API: window.CoC.keeperNotebookMerge = { mergeLegacy, LORE_MAP, FLAG_KEY }
   ═══════════════════════════════════════════════════════════════════════════ */

window.CoC = window.CoC || {};

(function () {
  'use strict';

  var FLAG_KEY = 'keeper-notebook-merged-v1';
  var LORE_FOLDER = 'Lore';

  // Campo da Lore → categoria e título do tópico no Diário.
  var LORE_MAP = {
    faccoes:     { category: 'observacao', title: 'Lore — Facções' },
    misterios:   { category: 'misterio',   title: 'Lore — Mistérios' },
    locais:      { category: 'local',      title: 'Lore — Locais' },
    pistas:      { category: 'pista',      title: 'Lore — Pistas' },
    personagens: { category: 'npc',        title: 'Lore — Personagens' },
    cronologia:  { category: 'cronologia', title: 'Lore — Cronologia' }
  };

  var TAG_CATEGORY = {
    pista: 'pista', pistas: 'pista', npc: 'npc', npcs: 'npc', local: 'local', locais: 'local',
    misterio: 'misterio', 'mistério': 'misterio', sessao: 'sessao', 'sessão': 'sessao',
    evento: 'evento', cronologia: 'cronologia'
  };

  function _ts(v) {
    var n = Number(v);
    if (n > 0) return n;
    var p = Date.parse(v);
    return isNaN(p) ? 0 : p;
  }

  function _isoDay(ts, fallback) {
    var n = Number(ts);
    if (n > 0) { try { return new Date(n).toISOString().slice(0, 10); } catch (e) {} }
    if (typeof ts === 'string' && /^\d{4}-\d{2}-\d{2}/.test(ts)) return ts.slice(0, 10);
    return fallback;
  }

  /**
   * @param {Array}  topics   tópicos atuais do Diário (não é mutado)
   * @param {Object} lore     { faccoes, misterios, ... } (keeper-lore) ou null
   * @param {Object} notesDb  { id → note } (keeper-notes-v1) ou null
   * @param {Object} env      { uuid(): string, today: 'AAAA-MM-DD' }
   * @returns {{ topics: Array, added: number, fromLore: number, fromNotes: number }}
   */
  function mergeLegacy(topics, lore, notesDb, env) {
    env = env || {};
    var uuid = env.uuid || function () { return 'm-' + Date.now().toString(36); };
    var today = env.today || '1970-01-01';
    var out = Array.isArray(topics) ? topics.slice() : [];
    var titles = {};
    out.forEach(function (t) { titles[String(t && t.title || '').trim().toLowerCase()] = true; });
    var fromLore = 0, fromNotes = 0;

    function push(t) {
      var key = t.title.trim().toLowerCase();
      if (titles[key]) return false;
      titles[key] = true;
      out.push(t);
      return true;
    }

    // 1) Lore: um tópico por campo preenchido, na pasta "Lore".
    if (lore && typeof lore === 'object') {
      Object.keys(LORE_MAP).forEach(function (field, i) {
        var text = lore[field];
        if (typeof text !== 'string' || !text.trim()) return;
        var m = LORE_MAP[field];
        if (push({
          id: uuid(), category: m.category, title: m.title, content: text,
          folder: LORE_FOLDER, date: today, order: i, images: []
        })) fromLore++;
      });
    }

    // 2) Notas Avançadas: uma nota → um tópico (pasta e data preservadas).
    if (notesDb && typeof notesDb === 'object') {
      var notes = Object.keys(notesDb).map(function (k) { return notesDb[k]; })
        .filter(function (n) { return n && typeof n === 'object' && !n.deletedAt; })
        .sort(function (a, b) { return _ts(a.createdAt) - _ts(b.createdAt); });
      notes.forEach(function (n) {
        var title = String(n.title || '').trim() || 'Nota sem título';
        var tags = Array.isArray(n.tags) ? n.tags.filter(Boolean).map(String) : [];
        var category = 'observacao';
        for (var i = 0; i < tags.length; i++) {
          var c = TAG_CATEGORY[tags[i].toLowerCase().replace(/^#/, '')];
          if (c) { category = c; break; }
        }
        var content = String(n.content || '');
        // Campos customizados (ex.: PV: 12) viram linhas no início do texto.
        var f = n.fields && typeof n.fields === 'object' ? n.fields : {};
        var fl = Object.keys(f).filter(function (k) { return f[k] !== '' && f[k] != null; })
          .map(function (k) { return k + ': ' + f[k]; });
        if (fl.length) content = fl.join('\n') + (content ? '\n\n' + content : '');
        if (tags.length) content += (content ? '\n\n' : '') + 'Tags: ' + tags.map(function (t) { return '#' + t.replace(/^#/, ''); }).join(' ');
        if (push({
          id: uuid(), category: category, title: title, content: content,
          folder: String(n.folder || '').trim() || 'Notas',
          date: _isoDay(n.createdAt, today), order: 100 + fromNotes, images: []
        })) fromNotes++;
      });
    }

    return { topics: out, added: fromLore + fromNotes, fromLore: fromLore, fromNotes: fromNotes };
  }

  window.CoC.keeperNotebookMerge = Object.freeze({
    mergeLegacy: mergeLegacy,
    LORE_MAP: LORE_MAP,
    FLAG_KEY: FLAG_KEY
  });
})();
