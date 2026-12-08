/* ═══════════════════════════════════════════════════════════════════════════
   AIMalexi RPG · js/shared/global-search.js
   Busca global da ficha (Ctrl+K / Cmd+K) — spec Personalização & Modos V1.

   Pesquisa em: perícias, atributos, armas, inventário, magias, grimórios,
   diário e abas. Selecionar um resultado navega até a aba certa (e, no caso
   de perícia, aplica o termo no filtro da lista). Match ignora acentos.

   Teclado: Ctrl+K abre · ↑↓ navegam · Enter seleciona · Esc fecha.
   Depende de: window.CoC.store. Atribui a window.CoC.globalSearch.
   ═══════════════════════════════════════════════════════════════════════════ */

window.CoC = window.CoC || {};

(function () {

  var overlay = null;
  var input   = null;
  var list    = null;
  var results = [];
  var active  = 0;

  function _fold(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function _goTab(tab) {
    var btn = document.querySelector('.desktop-tab[data-tab="' + tab + '"], .mobile-tab[data-tab="' + tab + '"]');
    if (btn) btn.click();
  }

  // ── Fontes de dados ─────────────────────────────────────────────────────
  function _collect() {
    var c = window.CoC.store && window.CoC.store.getState().character;
    var out = [];
    var playerMode = document.body.dataset.uiMode === "player";

    // Abas (atalhos de navegação)
    [["personagem", "Personagem"], ["pericias", "Perícias"], ["combate", "Combate"],
     ["inventario", "Inventário"], ["diario", "Diário"], ["log", "Log"]].forEach(function (t) {
      if (playerMode && (t[0] === "diario" || t[0] === "log")) return;
      out.push({ cat: "Ir para", label: t[1], key: _fold(t[1]), run: function () { _goTab(t[0]); } });
    });
    if (!c) return out;

    // Perícias: catálogo base (data/skills.js) mesclado com os valores do
    // personagem (character.skills guarda apenas as modificadas)
    var charSkills = c.skills || {};
    var seen = {};
    function _pushSkill(name, val) {
      if (seen[name]) return;
      seen[name] = true;
      out.push({
        cat: "Perícia", label: name + " — " + val + "%", key: _fold(name),
        run: function () {
          _goTab("pericias");
          var si = document.getElementById("skill-search-input");
          if (si) { si.value = name; si.dispatchEvent(new Event("input", { bubbles: true })); }
        }
      });
    }
    Object.keys(charSkills).forEach(function (name) {
      var s = charSkills[name];
      _pushSkill(name, Number(s && (s.value != null ? s.value : s.base)) || 0);
    });
    var catalog = (window.CoCData && window.CoCData.skills) || [];
    var rules = window.CoC.rules;
    catalog.forEach(function (s) {
      if (!s || !s.name) return;
      // Base derivada (Esquivar = DES/2, Língua Nativa = EDU): s.base cru dava 0%.
      var base = (rules && rules.calcSkillBase) ? rules.calcSkillBase(s.name, c.attributes) : (Number(s.base) || 0);
      _pushSkill(s.name, Number(base) || 0);
    });

    Object.keys(c.attributes || {}).forEach(function (code) {
      var a = c.attributes[code];
      out.push({ cat: "Atributo", label: code + " — " + (Number(a && a.value) || 0), key: _fold(code),
                 run: function () { _goTab("personagem"); } });
    });

    (c.weapons || []).forEach(function (w) {
      var n = w && (w.name || w.nome); if (!n) return;
      out.push({ cat: "Arma", label: n, key: _fold(n), run: function () { _goTab("combate"); } });
    });

    (c.inventory || []).forEach(function (it) {
      var n = typeof it === "string" ? it : it && (it.name || it.nome); if (!n) return;
      out.push({ cat: "Item", label: n, key: _fold(n), run: function () { _goTab("inventario"); } });
    });

    if (!playerMode) {
      (c.spells || []).forEach(function (sp) {
        var n = sp && (sp.name || sp.nome); if (!n) return;
        out.push({ cat: "Magia", label: n, key: _fold(n), run: function () { _goTab("combate"); } });
      });
      (c.tomes || []).forEach(function (t) {
        var n = t && (t.title || t.titulo || t.name); if (!n) return;
        out.push({ cat: "Grimório", label: n, key: _fold(n), run: function () { _goTab("combate"); } });
      });
      (c.journal || []).forEach(function (j) {
        var n = j && (j.title || j.titulo || (j.text || j.texto || "").slice(0, 40)); if (!n) return;
        out.push({ cat: "Diário", label: n, key: _fold(n + " " + (j.text || j.texto || "")), run: function () { _goTab("diario"); } });
      });
    }
    return out;
  }

  // ── Modo "Rolar teste": só o que se rola; escolher = rolar ───────────────
  var rollMode = false;
  var rollOpts = { difficulty: "regular", bp: "" };

  function _collectRolls() {
    var c = window.CoC.store && window.CoC.store.getState().character;
    var rv = window.CoC.views && window.CoC.views.rolls;
    if (!c || !rv) return [];
    var rules = window.CoC.rules;
    var out = [];
    var seen = {};
    var skills = c.skills || {};
    function val(name) {
      var sk = skills[name];
      if (sk && sk.value != null) return Number(sk.value) || 0;
      return (rules && rules.calcSkillBase) ? (Number(rules.calcSkillBase(name, c.attributes)) || 0) : 0;
    }
    function base(name) {
      return (rules && rules.calcSkillBase) ? (Number(rules.calcSkillBase(name, c.attributes)) || 0) : 0;
    }
    // Ordem sem busca: favoritas → perícias com pontos → Sanidade/Sorte →
    // demais perícias → características; dentro de cada faixa, maior valor primeiro.
    function pushSkill(name) {
      if (seen[name]) return; seen[name] = true;
      var v = val(name);
      var tier = (skills[name] && skills[name].fav) ? 4 : (v > base(name) ? 3 : 1);
      out.push({ cat: "Perícia", label: name + " — " + v + "%", key: _fold(name), rank: tier * 1000 + v,
                 run: function () { rv.rollSkill(name, { difficulty: rollOpts.difficulty, bp: rollOpts.bp }); } });
    }
    Object.keys(skills).forEach(pushSkill);
    var catalog = (window.CoCData && window.CoCData.skills) || [];
    catalog.forEach(function (d) { if (d && d.name) pushSkill(d.name); });

    out.push({ cat: "Sanidade", label: "Teste de Sanidade", key: _fold("sanidade san"), rank: 2001,
               run: function () { if (rv.rollSanity) rv.rollSanity({ bp: rollOpts.bp }); } });
    ["Sorte", "FOR", "CON", "TAM", "DES", "APA", "INT", "POD", "EDU"].forEach(function (code) {
      if (!c.attributes || !c.attributes[code]) return;
      var v = Number(c.attributes[code].value) || 0;
      out.push({ cat: code === "Sorte" ? "Sorte" : "Característica", label: code + " — " + v, key: _fold(code), rank: code === "Sorte" ? 2000 : v,
                 run: function () { rv.rollAttribute(code, { difficulty: rollOpts.difficulty, bp: rollOpts.bp }); } });
    });
    return out.sort(function (a, b) { return b.rank - a.rank; });
  }

  function _modsBar() {
    var bar = document.createElement("div");
    bar.className = "gs-mods";
    var groups = [
      ["difficulty", [["regular", "Regular"], ["hard", "Difícil"], ["extreme", "Extremo"]]],
      ["bp", [["bonus", "+ Bônus"], ["penalty", "+ Penalidade"]]]
    ];
    groups.forEach(function (g) {
      var key = g[0];
      var wrap = document.createElement("div");
      wrap.className = "gs-mods-row";
      g[1].forEach(function (it) {
        var b = document.createElement("button");
        b.type = "button"; b.textContent = it[1];
        b.setAttribute("aria-pressed", String(rollOpts[key] === it[0]));
        b.addEventListener("click", function () {
          rollOpts[key] = (key === "bp" && rollOpts.bp === it[0]) ? "" : it[0];
          Array.prototype.forEach.call(wrap.children, function (x, i) {
            x.setAttribute("aria-pressed", String(rollOpts[key] === g[1][i][0]));
          });
          if (input) input.focus();
        });
        wrap.appendChild(b);
      });
      bar.appendChild(wrap);
    });
    return bar;
  }

  // ── UI ──────────────────────────────────────────────────────────────────
  function _render(q) {
    var all = rollMode ? _collectRolls() : _collect();
    var folded = _fold(q);
    results = !folded ? all.slice(0, 12)
                      : all.filter(function (r) { return r.key.indexOf(folded) !== -1; }).slice(0, 20);
    active = 0;
    list.innerHTML = "";
    if (!results.length) {
      var empty = document.createElement("div");
      empty.className = "gs-empty";
      empty.textContent = "Nada encontrado para “" + q + "”.";
      list.appendChild(empty);
      return;
    }
    results.forEach(function (r, i) {
      var row = document.createElement("button");
      row.type = "button";
      row.className = "gs-item" + (i === active ? " active" : "");
      row.innerHTML = '<span class="gs-cat"></span><span class="gs-label"></span>';
      row.querySelector(".gs-cat").textContent = r.cat;
      row.querySelector(".gs-label").textContent = r.label;
      row.addEventListener("click", function () { _execute(i); });
      list.appendChild(row);
    });
  }

  function _setActive(i) {
    if (!results.length) return;
    active = (i + results.length) % results.length;
    Array.prototype.forEach.call(list.children, function (el, idx) {
      el.classList.toggle("active", idx === active);
    });
    var el = list.children[active];
    if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
  }

  function _execute(i) {
    var r = results[i];
    close();
    if (r && typeof r.run === "function") r.run();
  }

  // opts.roll = true → modo "Rolar teste": lista o que se rola (favoritas e
  // perícias com pontos primeiro), dificuldade/bônus no topo e o toque rola.
  function open(opts) {
    if (overlay) { close(); }
    rollMode = !!(opts && opts.roll);
    rollOpts = { difficulty: "regular", bp: "" };
    overlay = document.createElement("div");
    overlay.className = "gs-overlay" + (rollMode ? " gs-roll" : "");
    overlay.innerHTML =
      '<div class="gs-box" role="dialog" aria-label="' + (rollMode ? "Rolar teste" : "Busca global") + '">' +
        (rollMode ? '<div class="gs-title">🎲 Rolar teste</div>' : '') +
        '<input class="gs-input" type="search" placeholder="' +
          (rollMode ? "Perícia, característica, Sorte ou Sanidade…" : "Buscar perícia, item, arma, magia… (Esc fecha)") +
        '" autocomplete="off" />' +
        '<div class="gs-results"></div>' +
        '<div class="gs-hint">' + (rollMode ? "Toque para rolar · Esc fecha" : "↑↓ navegar · Enter abrir · Esc fechar") + '</div>' +
      '</div>';
    document.body.appendChild(overlay);
    input = overlay.querySelector(".gs-input");
    list  = overlay.querySelector(".gs-results");
    if (rollMode) overlay.querySelector(".gs-box").insertBefore(_modsBar(), list);

    overlay.addEventListener("mousedown", function (e) { if (e.target === overlay) close(); });
    input.addEventListener("input", function () { _render(input.value); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Escape")      { e.preventDefault(); close(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); _setActive(active + 1); }
      else if (e.key === "ArrowUp")   { e.preventDefault(); _setActive(active - 1); }
      else if (e.key === "Enter")     { e.preventDefault(); _execute(active); }
    });
    _render("");
    input.focus();
  }

  function close() {
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    overlay = null; input = null; list = null; results = []; active = 0; rollMode = false;
  }

  function init() {
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        if (overlay) close(); else open();
      }
    });
    var btn = document.getElementById("btn-global-search");
    if (btn) btn.addEventListener("click", function () { open(); });
  }

  window.CoC.globalSearch = { init: init, open: open, close: close };

})();
