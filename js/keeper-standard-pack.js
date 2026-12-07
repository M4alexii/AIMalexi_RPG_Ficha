/* ═══════════════════════════════════════════════════════════════════════════
   AIMalexi RPG · js/keeper-standard-pack.js
   "Pacote Padrão de Cthulhu" — atalho de partida para o Guardião.

   Carrega de uma vez:
   - As criaturas clássicas do Mythos já presentes em data/bestiary.js (descrições
     originais + fichas mecânicas; nada de texto/arte de obra protegida);
   - Uma ESTRUTURA inicial de campanha (Lore + tópicos-modelo no Diário) — apenas
     prompts/esqueleto genéricos, para o Mestre preencher e editar.

   Idempotente: só adiciona tópicos de Lore e tópicos-modelo (no Diário) que
   ainda não existem — nunca sobrescreve o que o Mestre escreveu.

   Expõe: window.CoC.keeperStandardPack = { init, loadPack }
   ═══════════════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  var PREFIX      = 'aimalexi-rpg/';
  var JOURNAL_KEY = 'keeper-journal-topics';
  var FLAG_KEY    = 'standard-pack-loaded';

  function _get(key, def) {
    try { var v = localStorage.getItem(PREFIX + key); return v == null ? def : JSON.parse(v); }
    catch (e) { return def; }
  }
  function _set(key, val) {
    try { localStorage.setItem(PREFIX + key, JSON.stringify(val)); } catch (e) {}
  }
  function _uuid() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
    return 'sp-' + Date.now() + '-' + Math.floor(Math.random() * 1e6);
  }
  function _toast(msg, opts) {
    var ui = window.CoC && window.CoC.ui;
    if (ui && ui.toast) ui.toast(msg, opts || {});
  }

  // Conteúdo ORIGINAL — só estrutura/prompts genéricos (nenhuma obra protegida).
  var LORE_TEMPLATE = {
    faccoes:     '## Culto principal\n- Nome:\n- Objetivo:\n- Líder:\n\n## Autoridades locais\n- \n\n## Possíveis aliados\n- ',
    misterios:   '## Mistério central\n- O que está acontecendo:\n- A verdade oculta:\n\n## Ameaça\n- O que acontece se os investigadores falharem:',
    locais:      '## Cidade-base\n- \n\n## Local da investigação\n- \n\n## Esconderijo / covil\n- ',
    pistas:      '## Pistas principais\n- (pista) → leva a:\n- (pista) → leva a:\n\n## Handouts\n- ',
    personagens: '## Aliados\n- Nome — papel:\n\n## Antagonistas\n- Nome — papel:\n\n## Testemunhas / informantes\n- ',
    cronologia:  '## Antes da campanha\n- \n\n## Durante a investigação\n- \n\n## Clímax\n- '
  };

  var JOURNAL_TEMPLATE = [
    { category: 'sessao',   title: 'Sessão 0 — Gancho inicial', content: 'Como os investigadores se conhecem e por que se envolvem na trama.\n\nGancho:\nLocal de partida:' },
    { category: 'misterio', title: 'Mistério central',          content: 'A verdade:\nO que o antagonista/culto quer:\nConsequência do fracasso:' },
    { category: 'npc',      title: 'NPC — modelo',              content: 'Nome:\nOcupação:\nAparência:\nMotivação:\nSegredo:\nFicha: (use o Bestiário para combatentes)' },
    { category: 'local',    title: 'Local — modelo',            content: 'Nome:\nDescrição:\nO que encontrar aqui:\nPerigos:' },
    { category: 'pista',    title: 'Pista — modelo',            content: 'O que é:\nOnde é encontrada:\nLeva a:' }
  ];

  // Caderno único: a estrutura de Lore entra como tópicos "Lore — …" no Diário
  // (pasta Lore). Só adiciona o que falta — nunca sobrescreve o que foi escrito.
  function _applyLore() {
    var M = window.CoC && window.CoC.keeperNotebookMerge;
    if (!M) return 0;
    var topics = _get(JOURNAL_KEY, []) || [];
    var r = M.mergeLegacy(topics, LORE_TEMPLATE, null, { uuid: _uuid, today: new Date().toISOString().slice(0, 10) });
    if (r.added) _set(JOURNAL_KEY, r.topics);
    return r.added;
  }

  // Adiciona só os tópicos-modelo que ainda não existem (compara por título).
  function _applyJournal() {
    var topics = _get(JOURNAL_KEY, []) || [];
    var existing = {};
    topics.forEach(function (t) { existing[(t.title || '').trim()] = true; });
    var added = 0;
    JOURNAL_TEMPLATE.forEach(function (tpl, i) {
      if (existing[tpl.title]) return;
      topics.push({
        id: _uuid(), category: tpl.category, title: tpl.title,
        content: tpl.content, date: new Date().toISOString().slice(0, 10), order: i
      });
      added++;
    });
    if (added) {
      _set(JOURNAL_KEY, topics);
      if (window.CoC && window.CoC.keeperJournal && window.CoC.keeperJournal.render) {
        window.CoC.keeperJournal.render();
      }
    }
    return added;
  }

  function loadPack() {
    var creatures = (window.CoCData && window.CoCData.bestiary) ? window.CoCData.bestiary.length : 0;
    var loreAdded = _applyLore();
    var added = _applyJournal();
    if (loreAdded && window.CoC && window.CoC.keeperJournal && window.CoC.keeperJournal.render) {
      window.CoC.keeperJournal.render();
    }
    _set(FLAG_KEY, true);

    var parts = [creatures + ' criaturas no Bestiário'];
    if (loreAdded) parts.push(loreAdded + ' tópicos de Lore no Diário');
    if (added)     parts.push(added + ' tópicos-modelo no Diário');
    if (parts.length === 1) parts.push('o Diário já tinha esses tópicos (preservado)');
    _toast('🧰 Pacote Padrão — ' + parts.join(' · '), { type: 'success', duration: 4200 });
  }

  function init() {
    var btn = document.getElementById('btn-load-standard-pack');
    if (!btn) return;
    btn.onclick = function () {
      var ui = window.CoC && window.CoC.ui;
      var loaded = _get(FLAG_KEY, false);
      if (loaded && ui && ui.confirm) {
        ui.confirm(
          'O Pacote Padrão já foi carregado. Recarregar só preenche campos vazios e adiciona modelos que faltarem — não sobrescreve o que você escreveu. Continuar?',
          { title: 'Recarregar Pacote Padrão' }
        ).then(function (ok) { if (ok) loadPack(); });
      } else {
        loadPack();
      }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.CoC = window.CoC || {};
  window.CoC.keeperStandardPack = { init: init, loadPack: loadPack };
})();
