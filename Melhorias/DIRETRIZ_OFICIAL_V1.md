# DIRETRIZ OFICIAL DEFINITIVA — AIMalexi RPG (Call of Cthulhu 7e)

> **Este é o ÚNICO documento oficial de verdade do projeto.** Ele substitui qualquer
> roadmap, backlog, plano de melhorias ou direcionamento anterior. Nenhum documento futuro
> redefine prioridades/roadmap/arquitetura sem solicitação explícita do proprietário.
>
> Os demais documentos (`CLAUDE.md`, `ARQUITETURA_V3.md`, `TODO_AUDIT_CoC7e.md`,
> `CONSTITUICAO_OPERACIONAL_V1.md`) são **subordinados** a este. As **decisões de
> arquitetura** (Vanilla zero-build, Preact Signals vendado, Supabase como transporte,
> offline-first) e a **Constituição operacional** permanecem válidas — esta diretriz as
> **estende**, não as contradiz. As **seções de roadmap** dos docs antigos estão **superadas**.

Última atualização: 2026-06-01.

---

## 0. Processo obrigatório (antes de qualquer implementação)

1. Auditar o estado atual do código.
2. Comparar com esta diretriz.
3. Identificar divergências.
4. Atualizar esta documentação oficial (incl. **Changelog**, §8).
5. Executar a alteração.

**Política de desenvolvimento:** após cada alteração → (1) rodar testes automatizados
(`node js/tests/runner.js`, agora com gate em CI), (2) validar funcionamento, (3) atualizar
este doc, (4) integrar ao ramo principal após validação (via PR). **Proibido:** criar
funcionalidade fora deste roadmap; reimplementar o que já existe (ver §7); decidir com base
em doc desatualizado; introduzir múltiplas fontes de verdade.

---

## 1. Visão do produto

Evoluir de uma ficha digital para uma **plataforma completa de gestão de campanhas de CoC 7e**:
Investigadores · Mestre · **Multiplayer online** · Dashboard de campanha · Biblioteca de regras
· Controle de combate · Registro de eventos · Gestão de lore.

## 2. Prioridade estratégica máxima — MULTIPLAYER ONLINE GRATUITO

Toda decisão arquitetural futura deve considerar: sincronização em tempo real, comunicação
remota, compatibilidade entre dispositivos, **persistência de campanha**, reconexão automática,
**operação gratuita** para os usuários.

**Requisitos:** Jogadores entram remotamente, atualizam ficha em tempo real, compartilham
eventos, recebem atualizações do Mestre. Mestre monitora a mesa, aplica alterações, gerencia
encontros/NPCs, registra eventos. **Persistência:** a campanha não pode sumir quando todos
desconectam → Event Log persistente + snapshot de campanha + reconexão + sincronização
incremental.

> **Princípio arquitetural travado para a Fase M:** sincronizar **EVENTOS/intents**, nunca
> "state inteiro". Assim Timeline, Lore, Diário, Dashboard e Replay derivam da mesma fundação.
> Essa fundação **já existe** (`js/core/event-log.js`, `event-ontology.js`, `replay-consumer.js`,
> `executor.js`, `session-export.js`); a Fase M consolida e leva ao remoto **sem trocar o modelo**.

## 3. Reestruturação da Ficha do Investigador

- **Imagem única**: o retrato existe **uma só vez** (proibida duplicação em cartões/cabeçalhos/painéis).
- **Desktop real** (não mobile ampliado): usar a largura para narrativa (história, personalidade,
  convicções, crenças, pessoas importantes, anotações); reduzir scroll.
- **Atributos** (FOR, CON, TAM, DES, APA, INT, POD, EDU): refazer o componente — destaque,
  espaçamento, legibilidade, consistência desktop/mobile.
- **Edição**: todos os atributos editáveis; alterações persistem, atualizam o store, respeitam
  o fluxo oficial de dados.
- **Rolagem de atributos**: painel **retrátil** (abrir → escolher atributo → escolher dificuldade
  → rolar), reusando a engine das perícias, sem ocupar espaço permanente, desktop+mobile.

## 4. Ocupações personalizadas (bug crítico)

Uma ocupação personalizada deve se comportar **exatamente** como uma oficial: sem perda de
pontos, duplicação ou inconsistência após reload/importação/sincronização. Auditoria completa
dos fluxos: criação, edição, persistência, redistribuição, recálculo. **Testes automatizados
específicos obrigatórios.**

## 5. Remoção do personagem padrão (Klein Moretti)

Remover completamente qualquer carregamento de "Klein Moretti". Ao iniciar: ficha limpa ou
**assistente de criação** (o sistema já tem criação rápida/templates).

## 6. Reestruturação da Ferramenta do Mestre

Mesmo padrão organizacional do Investigador. Corrigir sobreposição visual, nome de NPC vertical
na visão completa, responsividade (desktop/tablet/mobile). **Estrutura em 7 abas:**

1. **Investigadores** — visão completa (nome, retrato, PV, SAN, PM, Sorte, condições, status).
2. **Compêndio** — biblioteca integrada (regras, armas, equipamentos, itens, custos, preços, tabelas).
3. **NPCs** — gestão de NPCs/aliados/antagonistas/criaturas.
4. **Encontro e Combate** — adicionar investigadores/NPCs/criaturas; controlar iniciativa, dano,
   armadura, munição, condições, ferimentos graves, morte.
5. **Timeline e Event Log** — registro cronológico (rolagens/ações/alterações/eventos), persistente.
6. **Diário do Mestre (caderno único)** — lore (facções, mistérios, locais, pistas, cronologia,
   personagens), sessões, NPCs e notas num só lugar. *Emenda 2026-12-07 (decisão do proprietário):*
   a antiga separação Lore × Diário × Notas Avançadas gerava três lugares para a mesma anotação;
   foram unificados no Diário, com migração sem perda.

**Dashboard central do Mestre:** visão completa da mesa em tempo real — Investigadores
(PV/SAN/PM/Sorte/condições), Campanha (eventos/timeline/atividade), Combate (iniciativa/
participantes/status), Entidades (NPCs/monstros/aliados), Controle (dano/cura/condições/sessão).

## 7. Biblioteca oficial de regras e equipamentos

Referência integrada de CoC 7e. **Armas** (nome, dano, alcance, munição, custo, descrição);
**Equipamentos** (nome, categoria, peso, custo, descrição); **Economia** (preços, hospedagem,
alimentação, serviços, transporte); **Regras** (tabelas, referências, modificadores, custos,
danos). **Integração com a ficha:** ao adicionar armas/equipamentos/itens → (1) selecionar
existente ou (2) criar personalizado; a biblioteca é priorizada.

---

## Roadmap por fases (ordem aprovada pelo arquiteto)

| Ordem | Fase | Objetivo | Entregáveis-chave | Depende de |
|---|---|---|---|---|
| 1 | **G** Governança | Doc único + verdade | Esta diretriz, docs subordinados, fatos corrigidos, CI | — |
| 2 | **B** Quick wins/bugs | Estabilizar dados/UX | Klein, imagem única, ocupação personalizada (+testes), **B1** atributos (correção FUNCIONAL) + painel de rolagem | G |
| 3 | **M** Multiplayer durável **grátis** *(prioridade máx.)* | Campanha não some | **Event Sourcing leve** (eventos/intents, nunca state inteiro): EventLog persistente + snapshot + sync incremental + reconexão/fila offline (Supabase free) | B |
| 4 | **RI** Reestruturar Investigador | Desktop real | Layout p/ narrativa + **redesign visual dos atributos** + menos scroll | M |
| 5 | **RK** Reestruturar Keeper | 7 abas + correções | As 7 abas; fim de sobreposição/nome vertical; responsivo | M |
| 6 | **D** Dashboard do Mestre | Mesa ao vivo | Vitais/condições/eventos/iniciativa/entidades/controle | **RK** |
| 7 | **L** Biblioteca integrada | Referência CoC7e | Armas/equip./economia/regras + "selecionar \| criar" na ficha | **M** |
| 8 | **C** Combate avançado | Defesa/oposição | Dodge/Fight Back/Opposed, manobras (Build×Build), range bands | RK, D |
| ↻ | **Q** Qualidade contínua | Confiança | Gate CI (G), testes de ocupação/combate, E2E, regressão de migração | transversal |

**Sequência macro:** G → B → **M** → RI → RK → D → L → C, com **Q** transversal.

---

## §7-bis. Já implementado (NÃO reimplementar)

Auditoria de 2026-06-01 contra o código (não contra docs antigos):

- **`validateCharacter` está ATIVO** (boot e persistência via `js/shared/validators.js`).
- **Re-roll de Sorte para jovens 15-19**: feito (`js/investigator.js:570-582`).
- **Ajuste de atributos por idade**: parcial — `calcAgeAdjustments` calcula e é aplicado no
  `rollAllAttributes`; **resíduos** (Fase RI/B2): tiers de APA divergem do livro, distribuição
  é automática (não interativa), caminho de idade manual só mostra toast.
- **Core reativo (M1-M3 dos docs antigos)**: store/signals/bus/executor/event-log/views já existem.
- **Multiplayer local** (BroadcastChannel) e **Supabase Realtime Model A** (sem persistência) existem.
- **Dado**: usa `crypto.getRandomValues` (`dice.js`), com fallback `Math.random` só offline.

---

## §8. Changelog (estado anterior · atual · impacto · próxima etapa)

### 2026-06-01 — Sessão 1 (Fases G + B)

**Governança (G)**
- *Anterior:* docs em conflito (`CLAUDE.md` dizia cache "v5" e "M1 é o próximo"; testes ditos
  "manuais"); sem fonte única; sem gate de CI.
- *Atual:* esta diretriz vira fonte oficial; docs antigos subordinados; `CLAUDE.md` corrigido
  (cache **v22→v23**, status real, árvore de pastas, suíte Node de 16+1 testes); CI
  (`.github/workflows/ci.yml`) roda `node js/tests/runner.js` em push/PR.
- *Impacto:* fim da ambiguidade documental; regressões barradas por CI.
- *Próxima etapa:* manter changelog a cada mudança.

**Klein Moretti removido (B)**
- *Anterior:* botão "📜 Klein", opção do wizard e `presets/klein-moretti.js` carregavam o exemplo.
- *Atual:* botão, opção do wizard, `<script>` e entrada de precache removidos; preset deletado;
  boot sem personagem → assistente de criação.
- *Impacto:* início limpo; sem ficha de exemplo imposta.
- *Próxima etapa:* —

**Imagem única (B)**
- *Anterior:* retrato renderizado 2× (`#portrait-main` + espelho `#character-portrait` na sidebar).
- *Atual:* mantido só o `#portrait-main`; espelho removido.
- *Impacto:* sem redundância visual.
- *Próxima etapa:* reposicionamento definitivo no redesign desktop (Fase RI).

**Ocupação personalizada (B)**
- *Anterior:* migração v2→v3 renomeava perícias em `skills`/armas, mas **não** em
  `occupationSkills` → após reload, perícias livres da ocupação deixavam de casar e os pontos
  eram recontados como Interesse Pessoal (erro de distribuição).
- *Atual:* migração v3 também renomeia `occupationSkills`; novo `js/tests/test-occupation.js`
  trava o contrato de pontos (cálculo, contexto, atribuição, idempotência a reload).
- *Impacto:* distribuição estável após reload/importação para ocupações personalizadas e oficiais.
- *Próxima etapa:* validação em navegador dos fluxos de UI de criação/edição (Fase B/RI).

**Atributos — correção funcional + painel de rolagem (B1)**
- *Anterior:* edição `contenteditable` frágil (zerava em blur vazio); sem rolagem por atributo na sessão.
- *Atual:* parse robusto (sanitiza dígitos, blur vazio mantém valor); painel retrátil de rolagem
  reusando `window.CoC.views.rolls.rollAttribute`.
- *Impacto:* atributos editáveis com segurança; rolagem disponível desktop/mobile.
- *Próxima etapa:* redesign visual do componente (tamanho/grid/legibilidade) na Fase RI.

### 2026-06-01 — Sessão 2 (Fase RI — layout desktop do Investigador, conforme mockup do proprietário)

- *Anterior:* retrato ocupava uma coluna na seção de identidade (`portrait-bg-layout`);
  edição/atributos no sidebar; narrativa comprimida ao lado do retrato.
- *Atual:* **retrato único no topo da sidebar**; **botão "Editar Investigador"** no rodapé da
  sidebar; **vitais como pills coloridas** (PV vermelho · SAN azul · PM roxo · Sorte verde, com
  ícones); **atributos em grade 2 colunas** (≥901px) com valor em destaque. Aba **Personagem**
  reorganizada para usar a largura: Identidade (esq.) + Conceito/Traço de Personalidade/Hobbies
  (dir.) → **Background** em largura total → **Convicções · Crenças · Pessoas Importantes** em 3
  colunas → demais campos CoC (locais, posses, ferimentos, fobias, tomos, encontros, equipamento)
  num painel recolhível "Mais detalhes". Dois campos novos em `background`: `hobbies`, `convictions`.
- *Impacto:* layout desktop real (menos scroll, narrativa usando a largura), imagem única,
  atributos legíveis. Nenhum campo perdido (todos preservados/realocados).
- *Próxima etapa:* **verificação em navegador** do layout; depois seguir para a **Fase M**
  (multiplayer durável). Pendente da RI: refinamento fino de espaçamentos e ajuste do tier de APA.

### 2026-06-01 — Sessão 3 (Fase M — fundação da persistência durável)

- *Anterior:* multiplayer era "Model A" (Supabase Realtime broadcast-only); eventos evaporavam na
  desconexão; campanha só em sessionStorage (some ao fechar). Sem tabelas, RLS, fila offline ou replay-from-DB.
- *Atual:* design oficial em `FASE_M_ARQUITETURA.md` (Supabase compartilhado, PIN, RLS robusto).
  `supabase/schema.sql`: tabelas `campaigns` / `campaign_members` / `campaign_events` /
  `investigator_snapshots` + RLS por associação + RPCs `create_campaign`/`join_campaign` + eventos
  sagrados só do host. `js/campaign/campaign-persistence.js`: lógica desacoplada (client + storage
  injetados) — seq monotônico, dedupe/idempotência, late-join (snapshot + eventos > cursor) e outbox;
  coberta por `test-campaign-persistence.js`.
- *Impacto:* fundação **testável** (778/778) para campanha durável, sem depender de infra ao vivo.
- *Próxima etapa (M-live):* vendar o SDK Supabase, adapters reais (Supabase + IndexedDB),
  `useSupabase:true`, fiação em `supabase-transport`/`player-sync`, e verificação com projeto real.

### 2026-06-01 — Sessão 4 (Fase M — adapters live + outbox)

- *Anterior:* só a lógica pura de persistência (sem adapters concretos).
- *Atual:* `js/campaign/supabase-persistence-adapter.js` (contrato → supabase-js: insert/select/
  upsert + auth anônimo + RPCs `create_campaign`/`join_campaign`) e `js/campaign/outbox-indexeddb.js`
  (fila offline durável — cache síncrono + IndexedDB; fallback de memória). `.mcp.json` (MCP do
  Supabase) já na main. Verificação: **784/784** no CI (inclui outbox) + `node js/tests/mlive-integration.js`
  **14/14** (fluxo durável ponta-a-ponta com mock supabase-js: online/offline/drain/idempotência/snapshot/late-join).
- *Impacto:* camada de persistência completa e **verificada por mock**; falta só a fiação ao vivo.
- *Próxima etapa (go-live; exige o projeto Supabase do dono):* habilitar Anonymous sign-ins, rodar
  `schema.sql`, vendar o SDK, incluir os `<script>`, conectar em `supabase-transport`/`player-sync`,
  `useSupabase:true` + chaves, validar no navegador. `useSupabase` segue **desligado** (app intacto em modo local).

### 2026-06-01 — Sessão 5 (Fase RK — Keeper em 7 abas)

- *Anterior:* Keeper em grid de 3 colunas fixo (biblioteca/workspace/encontro+timeline+log); sem
  abas; sem Lore nem Diário do Mestre; Compêndio em página separada.
- *Atual:* `keeper.html` reorganizado em **7 abas** (Investigadores · Compêndio · NPCs · Encontro ·
  Timeline · Lore · Diário) **preservando todos os ids** (keeper.js intacto). `js/keeper-tabs.js`
  (controlador de abas, lembra a última) e `js/keeper-notes.js` (Lore por categoria + Diário,
  persistidos em localStorage). Compêndio embutido via iframe. Correção do nome de item de encontro
  (nowrap/ellipsis); sobreposição resolvida estruturalmente (sem coluna sticky). sw cache v24→v25.
- *Impacto:* ferramenta do Mestre organizada por abas; Lore e Diário ganham espaço próprio e durável.
- *Próxima etapa (RK-2):* condições/retrato na aba Investigadores; iniciativa/munição/ferimentos na
  de Combate; dados de equipamentos/preços no Compêndio; entrada manual na Timeline. Requer
  verificação visual em navegador.

### 2026-06-11 — Sessão 6 (Fase RK-2 — combate e timeline do Guardião)

- *Anterior:* tracker de Encontro sem iniciativa/munição; Ferimento Grave era só toast (e com
  `floor` no PV ímpar); Timeline só recebia eventos automáticos da campanha; cartas dos
  investigadores sem retrato; ambient-fx só no investigador.
- *Atual:* botão **⚡ Iniciativa** (DES decrescente, mortos no fim) + chip ⚡ DES; controle de
  munição 🔫 por criatura (define/gasta/avisa "vazio"); chip persistente 🩸 Fer. Grave (teste
  corrigido p/ metade exata do PV máx); entrada manual na Timeline (funciona sem campanha);
  avatar de iniciais no roster; `ambient-fx.js` no keeper.html. SW v91. Verificação: 1086/1086
  no runner + E2E Playwright (Chromium real: iniciativa ordena, munição zera, ferimento marca,
  evento manual aparece, chuva ativa em ⚙️).
- *Impacto:* a aba Encontro vira mesa de combate de verdade (ordem, recursos, estado visível) e a
  Timeline aceita narrativa do Guardião — RK-2 concluída exceto equipamentos/preços no Compêndio.
- *Próxima etapa:* dados de equipamentos/preços no Compêndio (conteúdo original, sem texto
  proprietário); retrato real (thumbnail) no roster exige decisão de payload no transport.

### 2026-06-23 — Sessão 7 (Q — fonte única de persistência/autoridade + testes)

Fase **Q** (qualidade contínua), Prioridade 1 (testes + desacoplamento de persistência).
Remedia achados críticos da auditoria de 2026-06-16 (C-01, C-02) pela mesma técnica que o
projeto já usa para `RENDER_MAP`/`BOUNDARY_FIELDS`: **derivar da `event-ontology` em vez de
manter listas paralelas à mão**.

- *Anterior:* `PERSIST_ACTIONS` (`persist-middleware.js`) era uma lista à mão que **omitia**
  ações `persists:true/live` (`SET_ATTRIBUTE`, `SET_BODY_SLOT`, `SET_ARMOR`, `RELOAD_WEAPON`,
  `MARK_SKILL_IMPROVEMENT`, `TOGGLE_SKILL_FAVORITE`, `SKILL_IMPROVED`, `ADD_MYTHOS`) → essas
  edições sumiam no reload se disparadas isoladas (C-01, crítico). `SACRED` (`actions.js`)
  divergia da ontologia: `ADD_MYTHOS` (sacred na ontologia) nem estava em `actions.TYPES`, e
  `isSacred('ADD_MYTHOS')` era `false` (C-02). O teste prometia checar essa concordância mas
  **não tinha asserção**; o caminho de migração de `storage.js` (v0→v3) tinha **0 testes**.
- *Atual:* `persist-middleware` deriva o conjunto de `eventOntology.CATALOG`
  (`persists===true && status==='live'`) via `CoC.core.derivePersistActions` no boot (lista
  estática vira só fallback); `isSacred()` consulta a ontologia (fallback estático), com
  `ADD_MYTHOS`/`RECALC_DERIVED` registrados em `TYPES`. Novo teste-guarda em
  `test-event-ontology.js` trava as duas concordâncias (com regressões C-01/C-02); novo
  `test-storage-migrations.js` cobre `runMigrations` v0→v3 (renames, colisão, criatura,
  occupationSkills, crédito, Mythos, idempotência). Verificação: **1144/1144** no runner.
- *Impacto:* elimina toda a classe de drift de catálogo; fecha a perda silenciosa de edições;
  autoridade sagrada correta para multiplayer; rede de testes no caminho de persistência mais
  arriscado. Mudanças aditivas — diff-guard inalterado, sem amplificação de escrita.
- *Próxima etapa (Q, fast-follow):* coerção `Number(...)||0` nos reducers de vitais + `schema.js`
  (M-02/M-03); `QuotaExceededError`→`type:"quota"` e flush síncrono no exit (STOR-02/03);
  varredura XSS crítica (V-01/V-03/F06/CMP-V1). Depois, P2: extrair `rollAllAttributes()` do
  orquestrador para o engine.

### 2026-12-07 — Sessão 8 (Q — auditoria de reativação, Fases 3–4)

Fase **Q**. Retomada após 167 dias parado (último commit 2026-06-23). Auditoria somente
leitura (relatórios GATE 0/1 fora do repo) aprovou: testes-ouro + correções V-01/V-03,
AUD-01 (Desastre por dificuldade), AUD-03 (contraste), STOR-02 + AUD-04 (quota/persist),
AUD-05/AUD-06 (evolução, Forçar/Sorte). Um commit por item.

- *Anterior:* ficha importada com HTML no ícone da arma executava script no resumo
  (V-01) e no arsenal (V-03); sem testes-ouro de regras.
- *Atual:* escape nos pontos de `innerHTML` de `dashboard.js`/`combat.js`;
  `test-coc7e-golden.js` e `test-xss-views.js` no runner. SW v115.
- *Impacto:* fecha o XSS armazenado mais provável (import de JSON compartilhado).
- *AUD-01:* `dice.gradeRoll` calculava o Desastre com o valor cru da perícia; agora usa o
  alvo da dificuldade (regra do valor exigido). Bloqueia Gastar Sorte/Forçar nesses casos
  (o painel pós-rolagem já excluía `fumble`). Vetores em `test-coc7e-golden.js`. SW v116.
- *AUD-03:* tokens de texto `--ink-faded`/`--err`/`--fail` (e `--ink-dim` do eldritch) passam a
  ≥4.5:1 nos 12 temas × 4 fundos; `test-theme-contrast.js` trava o piso. Fora do escopo e ainda
  abaixo do alvo: `--accent` como UI (3:1) em arkham/cosmic/agencia e `--on-accent` em
  lovecraft/miskatonic/sepia/obsidian. SW v117.
- *STOR-02 + AUD-04:* quota do IDB agora avisa (`classifyWriteError`); `requestPersistence()`
  pede armazenamento persistente após a 1ª gravação (estado em `storage.persistState`). Sem
  mudança de schema, chaves ou DB_VERSION. Pendente: mostrar `persistState` no lembrete de backup. SW v118.
- *AUD-05/AUD-06:* política pós-rolagem extraída para o engine (`postRollOptions`,
  `shouldMarkImprovement`, `isCombatSkill` em `coc7e-rules.js`, Constituição §3); `rolls.js` e
  `investigator.js` só consomem. Marca de evolução via executor. SW v119.
- *Próxima etapa:* decisões pendentes do proprietário — C-03 (modelo de morte/morrendo da 7e),
  AUD-08 (persistência fora do orquestrador), CDN/SRI do Supabase, aviso Chaosium; Fase 6
  (viabilidade da Mesa 2.5D/3D, somente leitura).

### 2026-12-07 — Sessão 9 (UX do jogador e do Guardião — PR 64)

Análise de UX rodando o app (celular 390 px e desktop, Guardião + jogador em duas abas);
o proprietário aprovou os 3 primeiros passos, o caderno único e o pedido de teste.

- *Anterior:* Sorte/Forçar só dentro da aba Log (invisível no celular); Crédito cobrado do
  Interesse; bloco do personagem no topo de toda aba no celular; KPIs do Guardião duplicados;
  Guardião sem como pedir teste; teste de SAN não chegava ao Guardião; três cadernos.
- *Atual:* J1 painel pós-rolagem junto ao aviso; J2 Crédito no pool da ocupação
  (`buildOccupationContext`); lateral só na aba Personagem (≤767 px); `KEEPER_ROLL_REQUEST`
  (`roll-request.js`) e `rolls.rollSanity` via executor; caderno único
  (`keeper-notebook-merge.js`, chaves antigas preservadas). SW v121 → v125.
- *Impacto:* menos toques por teste, regra de pontos correta, Guardião conduz testes pela ficha
  ao lado do Roll20, um só lugar para anotar.
- *Próxima etapa:* demais itens da análise (J4–J11, G3–G8) aguardam priorização do proprietário.

### 2026-12-08 — Sessão 10 (UX — segunda leva aprovada)

- *Anterior:* Diário do Guardião fora do backup (só existia no aparelho); "Rolar teste" só
  abria a busca; busca mostrava base errada; botão ○ de evolução com 250 px ao lado de um dado
  de 56 px no celular; sem ataque desarmado no Combate.
- *Atual:* Exportar/Importar do Guardião leva criaturas + Diário (`mergeJournalImport`, sem
  duplicar); modo rolagem da busca (`globalSearch.open({roll:true})`, dificuldade e B/P);
  linha de perícia no celular com dado grande e evolução 32 px; card virtual "Desarmado"
  (Lutar (Briga), 1D3+DB) não gravado em `c.weapons`. SW v126 → v129.
- *Impacto:* anotações do Guardião sobrevivem a troca de aparelho; 1 toque para rolar qualquer
  teste; menos toques acidentais; briga sem cadastro.
- *Próxima etapa:* J6–J9, G3–G8 aguardam priorização.

---

## §9. Critérios de sucesso (da diretriz)

Multiplayer online como prioridade · Dashboard do Mestre implementado · Keeper em abas · Layout
do Investigador corrigido · Atributos editáveis e legíveis · Rolagem de atributos disponível ·
Klein não carregado automaticamente · Biblioteca integrada à ficha · Bug de ocupação
personalizada eliminado · Fonte oficial única · Evolução registrada consistentemente · Sistema
preparado para evolução contínua sem ambiguidade arquitetural.
