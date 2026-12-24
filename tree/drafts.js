(() => {
  'use strict';

  const storeName = 'drafts';
  const draftKey = 'current';

  // 트리 한 개를 사진과 함께 이 브라우저에 보관합니다. 이전 초안은 저장이 끝나야 교체됩니다.
  function accessDraft(mode, operation) {
    return new Promise((resolve, reject) => {
      // 저장소 접근이 차단되어 open() 자체가 예외를 던져도 호출한 화면에 오류가 전달됩니다.
      const opening = globalThis.indexedDB.open('dear-tree-v1', 1);
      let blocked = false;
      opening.onupgradeneeded = () => opening.result.createObjectStore(storeName);
      opening.onerror = () => reject(opening.error);
      opening.onblocked = () => {
        blocked = true;
        reject(new Error('다른 탭의 트리 페이지를 닫고 다시 시도해 주세요.'));
      };
      opening.onsuccess = () => {
        const db = opening.result;
        // 차단됐던 요청이 나중에 열려도 오래된 초안으로 덮어쓰지 않습니다.
        if (blocked) return db.close();

        try {
          const tx = db.transaction(storeName, mode);
          db.onversionchange = () => {
            db.close();
            reject(new Error('초안 저장소가 변경됐어요. 페이지를 새로 열어 주세요.'));
            tx.abort();
          };
          tx.onabort = () => {
            db.close();
            reject(tx.error || new Error('초안 처리 중 작업이 취소됐어요.'));
          };
          const request = operation(tx.objectStore(storeName));
          request.onerror = () => reject(request.error);
          // 용량 부족 등으로 마지막에 실패할 수도 있어 트랜잭션 완료까지 기다립니다.
          tx.oncomplete = () => {
            db.close();
            resolve(mode === 'readonly' ? request.result ?? null : undefined);
          };
        } catch (error) {
          db.close();
          reject(error);
        }
      };
    });
  }

  globalThis.TreeDraft = {
    load: () => accessDraft('readonly', store => store.get(draftKey)),
    save: model => accessDraft('readwrite', store => store.put(model, draftKey))
  };
})();
