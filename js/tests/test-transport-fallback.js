/* ═══════════════════════════════════════════════════════════════════════════
   AIMalexi RPG · js/tests/test-transport-fallback.js
   Fase A: sem SDK do Supabase, o transport local (BroadcastChannel) é mantido;
   com SDK, o remoto assume.
   Carregado por runner.js (assert/assertEq/group globais).
   ═══════════════════════════════════════════════════════════════════════════ */

'use strict';

(function () {
  const path = require('path');
  const file = path.join(__dirname, '..', 'campaign', 'supabase-transport.js');

  function loadWith(sdk) {
    const saved = { cfg: window.CoC.config, sdk: window.supabase, camp: window.CoC.campaign };
    window.CoC.config = { useSupabase: true, supabaseUrl: 'https://x.supabase.co', supabaseKey: 'k' };
    window.CoC.campaign = { transport: { name: 'local' } };
    if (sdk) window.supabase = sdk; else delete window.supabase;
    const info = console.info, warn = console.warn;
    console.info = console.warn = function () {};
    delete require.cache[require.resolve(file)];
    require(file);
    console.info = info; console.warn = warn;
    const out = { transport: window.CoC.campaign.transport, mode: window.CoC.campaign.transportMode, sb: window.CoC.campaign.supabaseTransport };
    window.CoC.config = saved.cfg; window.CoC.campaign = saved.camp;
    if (saved.sdk) window.supabase = saved.sdk; else delete window.supabase;
    return out;
  }

  group('Transport — fallback quando o SDK do Supabase não carrega (Fase A)');
  const noSdk = loadWith(null);
  assertEq(noSdk.transport.name, 'local', 'sem SDK: mantém o transport local');
  assertEq(noSdk.mode, 'local', 'sem SDK: transportMode = local');

  const withSdk = loadWith({ createClient: function () { return {}; } });
  assert(withSdk.transport === withSdk.sb, 'com SDK: transport remoto assume');
  assertEq(withSdk.mode, 'remote', 'com SDK: transportMode = remote');
})();
