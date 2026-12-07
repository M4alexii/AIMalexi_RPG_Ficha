/* ═══════════════════════════════════════════════════════════════════════════
   AIMalexi RPG · js/tests/test-storage-persistence.js
   Cota cheia no IndexedDB (STOR-02) e pedido de armazenamento persistente (AUD-04).

   - classifyWriteError: QuotaExceededError (IDB/LS) e códigos legados viram
     "quota" — só esse tipo dispara o aviso "exporte o JSON" na ficha.
   - requestPersistence: chama navigator.storage.persist() uma única vez e
     reporta "unsupported" quando a API não existe.

   Carregado por runner.js, que expõe assert(), assertEq() e group() como globais.
   ═══════════════════════════════════════════════════════════════════════════ */

'use strict';

(function () {
  const S = window.CoC.storage;

  group('Storage — erro de cota vira "quota" no IndexedDB (STOR-02)');

  assert(typeof S.classifyWriteError === 'function', 'storage expõe classifyWriteError');
  if (typeof S.classifyWriteError === 'function') {
    const quotaIDB = { name: 'QuotaExceededError', message: 'The quota has been exceeded.' };
    assertEq(S.classifyWriteError(quotaIDB), 'quota', 'QuotaExceededError (tx.error do IDB) → quota');
    assertEq(S.classifyWriteError({ name: 'NS_ERROR_DOM_QUOTA_REACHED' }), 'quota', 'Firefox legado → quota');
    assertEq(S.classifyWriteError({ name: 'Error', code: 22 }), 'quota', 'código 22 → quota');
    assertEq(S.classifyWriteError({ name: 'AbortError' }), 'write', 'outros erros seguem "write"');
    assertEq(S.classifyWriteError(null), 'write', 'erro nulo → write');
  }

  group('Storage — navigator.storage.persist() pedido uma vez (AUD-04)');

  assert(typeof S.requestPersistence === 'function', 'storage expõe requestPersistence');
  if (typeof S.requestPersistence === 'function') {
    const hadNav = Object.prototype.hasOwnProperty.call(global, 'navigator');
    const savedNav = global.navigator;
    let calls = 0;
    try {
      Object.defineProperty(global, 'navigator', {
        configurable: true, writable: true,
        value: { storage: { persist: function () { calls++; return Promise.resolve(true); } } },
      });
      const first = S.requestPersistence();
      const second = S.requestPersistence();
      assertEq(first, 'pending', 'primeira chamada pede persistência (estado pending)');
      assertEq(calls, 1, 'persist() é chamado uma única vez mesmo com chamadas repetidas');
      assert(second === 'pending' || second === 'granted', 'segunda chamada só devolve o estado');
    } finally {
      if (hadNav) Object.defineProperty(global, 'navigator', { configurable: true, writable: true, value: savedNav });
      else delete global.navigator;
    }
  }
})();
