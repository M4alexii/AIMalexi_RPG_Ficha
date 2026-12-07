/* ═══════════════════════════════════════════════════════════════════════════
   AIMalexi RPG · js/views/rolls.js
   M3.4 — Fatia: Rolls (pipeline de rolagens CoC 7e)

   Responsabilidades:
     core:   rollSkill, rollAttribute, registerRoll (pipeline central)
     UI:     logAndToast, presentPostRollActions, pushRoll
     sync:   setRollMods (investigator.js sincroniza após cada mudança de mod)

   Fronteiras:
     attackWithWeapon() → fica em investigator.js (domínio Weapons)
     attackWithWeapon() chama window.CoC.views.rolls.registerRoll(entry)

   Side-effects via Bus:
     "roll:badge-inc"         → investigator.js incrementa badge FAB
     "rolls:persist-requested"→ investigator.js chama persistCurrent()
     "roll:logged"            → subscriber externo (luck.js) → logAndToast()

   Expõe: window.CoC.views.rolls = { init, logAndToast, registerRoll,
                                     rollSkill, rollAttribute, setRollMods }

   Depende de: js/core/{bus,store}.js  js/shared/ui-components.js
               js/engine/dice.js  js/views/luck.js (opcional — via window.CoC.views.luck)
   ═══════════════════════════════════════════════════════════════════════════ */

window.CoC       = window.CoC       || {};
window.CoC.views = window.CoC.views || {};

(function () {

  const { $, el, escapeHtml, toastRoll, appendRoll, modal: _modal, confirm } = window.CoC.ui;
  const dice        = window.CoC.dice;
  const cocStore    = window.CoC.store;
  const bus         = window.CoC.bus;
  const cocExecutor = window.CoC.core.executor;

  // Estado interno de modificadores de rolagem — sincronizado por investigator.js
  let _mods = { difficulty: "regular", bp: "" };

  function setRollMods(mods) {
    _mods = mods || { difficulty: "regular", bp: "" };
  }

  // ── Helper privado (mesma lógica de getSkillValue em investigator.js) ─────

  function _getSkillValue(c, name) {
    const direct = Number(c?.skills?.[name]?.value);
    if (!isNaN(direct)) return direct;
    const def = window.CoCData.findSkill(name) ||
                window.CoCData.findSkill(name.replace(/\s*\(.+\)$/, ""));
    if (!def) return 0;
    const attrs = Object.fromEntries(
      Object.entries(c?.attributes || {}).map(([k, x]) => [k, x.value])
    );
    if (def.baseFormula === "DES/2") return Math.floor((attrs.DES || 0) / 2);
    if (def.baseFormula === "EDU")   return attrs.EDU || 0;
    return Number(def.base) || 0;
  }

  // ── Log + Toast ────────────────────────────────────────────────────────────

  function logAndToast(entry) {
    const log = $("#roll-log");
    if (log) appendRoll(log, entry);
    if (entry?.level) toastRoll(entry);
    bus.publish("roll:badge-inc", {});
  }

  // ── Pipeline central ───────────────────────────────────────────────────────

  function registerRoll(entry) {
    logAndToast(entry);
    bus.publish("rolls:persist-requested", {});
    presentPostRollActions(entry);
  }

  // ── Rolagem de perícia ─────────────────────────────────────────────────────

  function rollSkill(name, opts = {}) {
    const c          = cocStore.getState().character;
    const v          = _getSkillValue(c, name);
    const difficulty = opts.difficulty || _mods.difficulty || "regular";
    const bp         = opts.bp != null ? opts.bp : (_mods.bp || null);
    const result     = dice.rollD100(bp || null);
    const { level, target, met } = dice.gradeRoll(result.value, v, difficulty);

    // luckCost snapshot em roll-time — evita temporal coupling no click-handler
    const luckCost = Math.max(0, result.value - target);

    const entry = {
      kind:       "skill",
      skill:      name + (opts.pushed ? "  ⚠ PUSHED" : ""),
      skillRaw:   name,
      target,
      targetRaw:  v,
      d100:       result.value,
      level,
      met,
      difficulty,
      note:       bp ? `[${bp}]` : "",
      pushed:     !!opts.pushed,
      luckCost,
    };

    // Pushed rolls → PUSH_ROLL (contexto causal separado no trace)
    const actionType = opts.pushed ? 'PUSH_ROLL' : 'ROLL_SKILL';
    cocExecutor.execute({
      type: actionType,
      payload: {
        skillName:     name,
        skillValue:    v,
        roll:          result.value,
        level,
        met,
        difficulty,
        bp:            bp || null,
        pushed:        !!opts.pushed,
        originalRoll:  opts.originalRoll  || null,
        originalLevel: opts.originalLevel || null,
      },
    });

    registerRoll(entry);
    return entry;  // permite ao chamador auto-marcar perícia ou registrar efeitos
  }

  // ── Rolagem de atributo ────────────────────────────────────────────────────

  function rollAttribute(code, opts = {}) {
    const c          = cocStore.getState().character;
    const v          = Number(c?.attributes?.[code]?.value) || 0;
    const difficulty = opts.difficulty || _mods.difficulty || "regular";
    const bp         = opts.bp != null ? opts.bp : (_mods.bp || null);
    const result     = dice.rollD100(bp || null);
    const { level, target, met } = dice.gradeRoll(result.value, v, difficulty);

    const entry = {
      kind:      "attribute",
      skill:     code,
      skillRaw:  code,
      target,
      targetRaw: v,
      label:     difficulty === "regular" ? v : `${v} → ${difficulty === "hard" ? "Difícil" : "Extremo"} ${target}`,
      d100:      result.value,
      level,
      met,
      difficulty,
      pushed:    false
    };

    cocExecutor.execute({
      type: 'ROLL_ATTRIBUTE',
      payload: {
        attribute: code,
        result:    v,
        roll:      result.value,
        level,
        met,
        difficulty,
        bp:        bp || null,
      },
    });

    registerRoll(entry);
  }

  // ── Teste de Sanidade ─────────────────────────────────────────────────────
  // Pass/fail contra a SAN atual (sem graus de dificuldade). Passa pelo executor
  // como ROLL_ATTRIBUTE("Sanidade") para o Guardião ver o resultado na timeline —
  // antes ia só para o log local.
  function rollSanity(opts = {}) {
    const c   = cocStore.getState().character;
    const san = Number(c?.derived?.SAN?.current ?? c?.derived?.SAN?.value) || 0;
    const bp  = opts.bp != null ? opts.bp : (_mods.bp || null);
    const result = dice.rollD100(bp || null);
    const graded = dice.gradeRoll(result.value, san, "regular");
    const entry = {
      kind:  "san-check",
      skill: "🧠 Teste de Sanidade",
      target: san,
      d100:  result.value,
      level: graded.level,
      met:   graded.met,
      note:  graded.met ? "Sanidade preservada" : "⚠ Perda de Sanidade — veja a fonte do horror",
      luckCost: 0,
    };
    cocExecutor.execute({
      type: 'ROLL_ATTRIBUTE',
      payload: {
        attribute: "Sanidade", result: san, roll: result.value,
        level: graded.level, met: graded.met, difficulty: "regular", bp: bp || null,
      },
    });
    registerRoll(entry);
    return entry;
  }

  // ── Pedido de teste do Guardião (KEEPER_ROLL_REQUEST) ─────────────────────
  // Cartão fixo junto aos avisos: "O Guardião pede: Furtividade (Difícil)".
  // Fica até o jogador rolar ou dispensar; o resultado volta pelo trace normal.
  const _seenRequests = new Set();
  function presentRollRequest(req) {
    const RR = window.CoC.campaign && window.CoC.campaign.rollRequest;
    if (!RR || !req || !req.skill || _seenRequests.has(req.requestId)) return;
    _seenRequests.add(req.requestId);
    const host = document.querySelector(".toast-container") || (() => {
      // garante o container (o 1º aviso o cria)
      if (window.CoC.ui && window.CoC.ui.toast) window.CoC.ui.toast("O Guardião pediu um teste.", { type: "info", duration: 1500 });
      return document.querySelector(".toast-container");
    })();
    if (!host) return;
    const old = host.querySelectorAll(".roll-request-card");
    if (old.length >= 3) old[0].remove();

    const card = el("div", {
      class: "roll-request-card",
      role: "alert",
      style: {
        pointerEvents: "auto", maxWidth: "420px", minWidth: "260px",
        background: "var(--bg-card-hi)", color: "var(--ink)",
        border: "1px solid var(--brass)", borderLeft: "4px solid var(--brass)",
        borderRadius: "var(--radius)", padding: "0.6rem 0.75rem",
        boxShadow: "0 4px 18px rgba(0,0,0,0.6)", fontSize: "0.9rem"
      }
    });
    card.appendChild(el("div", {
      style: { fontFamily: "var(--font-mono)", fontSize: "0.7rem", letterSpacing: "0.08em",
               textTransform: "uppercase", color: "var(--ink-dim)", marginBottom: "0.2rem" }
    }, ["🎲 O Guardião pede um teste"]));
    card.appendChild(el("div", {
      style: { fontFamily: "var(--font-serif)", fontSize: "1.05rem", marginBottom: req.note ? "0.2rem" : "0.45rem" }
    }, [RR.label(req)]));
    if (req.note) card.appendChild(el("div", {
      style: { fontStyle: "italic", color: "var(--ink-dim)", marginBottom: "0.45rem" }
    }, [req.note]));

    const row = el("div", { style: { display: "flex", gap: "0.35rem", flexWrap: "wrap" } });
    row.appendChild(el("button", {
      class: "btn-primary",
      on: { click: () => {
        card.remove();
        const t = RR.resolve(req.skill);
        const o = { difficulty: req.difficulty || "regular", bp: req.bp || "" };
        if (t.kind === "san") rollSanity({ bp: "" });
        else if (t.kind === "attribute") rollAttribute(t.code, o);
        else rollSkill(t.name, o);
      } }
    }, ["🎲 Rolar"]));
    row.appendChild(el("button", { class: "btn-ghost", on: { click: () => card.remove() } }, ["Agora não"]));
    card.appendChild(row);
    host.appendChild(card);
    try { if (navigator.vibrate) navigator.vibrate(60); } catch (e) { /* opcional */ }
  }

  // ── Painel pós-rolagem (efêmero — aparece no #roll-log) ───────────────────

  function presentPostRollActions(entry) {
    const old = $("#post-roll-actions");
    if (old) old.remove();
    if (!entry || entry.kind === "weapon-attack") return;

    const c        = cocStore.getState().character;
    const luck     = Number(c?.attributes?.Sorte?.value) || 0;
    // Regras de Forçar / Gastar Sorte vivem no engine (coc7e-rules.postRollOptions):
    // luckCost vem do snapshot de roll-time; Desastre, combate, Sorte e SAN bloqueiam.
    const opts         = window.CoC.rules.postRollOptions(entry, luck);
    const luckCost     = opts.luckCost;
    const canSpendLuck = opts.canSpendLuck;
    const canPush      = opts.canPush;

    if (!canSpendLuck && !canPush) return;

    const panel = el("div", {
      id: "post-roll-actions",
      class: "post-roll-actions",
      style: {
        marginTop: "0.5rem", padding: "0.5rem 0.6rem",
        background: "var(--bg-card-hi)",
        borderLeft: "3px solid var(--brass)",
        borderRadius: "var(--radius)",
        fontSize: "0.8rem"
      }
    });

    const dimEntry = entry.skillRaw || entry.skill || "rolagem";
    const header = el("div", {
      style: {
        color: "var(--ink-dim)", marginBottom: "0.35rem",
        fontFamily: "var(--font-mono)", fontSize: "0.7rem",
        letterSpacing: "0.08em", textTransform: "uppercase"
      }
    }, [`Ações pós-rolagem · ${dimEntry}`]);
    panel.appendChild(header);

    const row = el("div", { style: { display: "flex", gap: "0.35rem", flexWrap: "wrap" } });

    if (canSpendLuck) {
      const btn  = el("button", {
        class: "btn-primary",
        title: `Reduz sua Sorte em ${luckCost} para tornar este teste um sucesso Regular.`,
        on: { click: () => window.CoC.views.luck.spendLuck(entry, luckCost) }
      }, [`🍀 Gastar ${luckCost} Sorte (vira Regular)`]);
      row.appendChild(btn);
    }

    if (canPush) {
      // Captura mods atuais no momento em que o painel é criado
      const modsSnapshot = Object.assign({}, _mods);
      const btn = el("button", {
        class: "btn-danger",
        title: "Forçar o destino — o conhecimento tem um preço.",
        on: { click: () => pushRoll(entry, modsSnapshot) }
      }, ["🌀 Forçar o Destino"]);
      row.appendChild(btn);
    }

    const dismiss = el("button", {
      class: "btn-ghost",
      on: { click: () => panel.remove() }
    }, ["Dispensar"]);
    row.appendChild(dismiss);
    panel.appendChild(row);

    // Onde mostrar: no Log quando ele está à vista; senão (celular, ou outra aba
    // ativa no desktop) junto ao aviso de resultado, para Sorte/Forçar nunca
    // ficarem escondidos. Um único #post-roll-actions — luck.js e pushRoll o removem.
    const log = $("#roll-log");
    if (log && log.offsetParent !== null) {
      log.insertBefore(panel, log.firstChild.nextSibling || null);
      return;
    }
    const host = document.querySelector(".toast-container");
    if (!host) { if (log) log.insertBefore(panel, log.firstChild.nextSibling || null); return; }
    panel.classList.add("post-roll-floating");
    Object.assign(panel.style, {
      pointerEvents: "auto", maxWidth: "420px", minWidth: "260px",
      boxShadow: "0 4px 18px rgba(0,0,0,0.6)", border: "1px solid var(--brass)",
      borderLeft: "3px solid var(--brass)", marginTop: "0"
    });
    host.appendChild(panel);
    // Some sozinho depois de um tempo (a decisão é no calor do momento).
    setTimeout(() => { if (panel.isConnected) panel.remove(); }, 15000);
  }

  // ── Forçar rolagem (Push) ─────────────────────────────────────────────────

  async function pushRoll(entry, mods = {}) {
    const old = $("#post-roll-actions");
    if (old) old.remove();

    const confirmed = await confirm(
      `Tentar novamente em "${entry.skillRaw || entry.skill}"? O conhecimento tem um preço. Se falhar, o Guardião decide a consequência.`,
      { title: "🌀 Forçar o Destino", danger: true, confirmLabel: "Forçar o Destino" }
    );
    if (!confirmed) return;

    const opts = {
      pushed:        true,
      difficulty:    mods.difficulty    || "regular",
      bp:            mods.bp            || "",
      originalRoll:  entry.d100,
      originalLevel: entry.level,
    };

    if (entry.kind === "skill") {
      rollSkill(entry.skillRaw, opts);
    } else if (entry.kind === "attribute") {
      rollAttribute(entry.skillRaw, opts);
    }
  }

  // ── Init ──────────────────────────────────────────────────────────────────

  function initRolls() {
    bus.subscribe("roll:logged", logAndToast);
  }

  // ── API pública ───────────────────────────────────────────────────────────

  window.CoC.views.rolls = Object.freeze({
    init:         initRolls,
    logAndToast,
    registerRoll,
    rollSkill,
    rollAttribute,
    rollSanity,
    presentRollRequest,
    setRollMods,
  });

})();
