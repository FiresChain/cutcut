// Keep original files as blobs. Only decode the selected photo, never the entire shelf.
const photoHistory = (() => {
  const limit = 12;
  let db;
  async function store(mode, work) {
    if (!db) {
      db = new Promise((resolve, reject) => {
        const request = indexedDB.open('cutcut-photos', 1);
        request.onupgradeneeded = () => request.result.createObjectStore('photos', {keyPath: 'id'});
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(new Error('Blocked'));
      });
    }
    const connection = await db;
    return new Promise((resolve, reject) => {
      const tx = connection.transaction('photos', mode);
      const result = work(tx.objectStore('photos'));
      tx.oncomplete = () => resolve(result?.result);
      tx.onabort = () => reject(tx.error);
    });
  }

  const newest = (a, b) => b.updated - a.updated;
  async function list() {
    return (await store('readonly', photos => photos.getAll())).sort(newest);
  }
  function save(item) {
    return store('readwrite', photos => {
      photos.put(item);
      const all = photos.getAll();
      all.onsuccess = () => {
        for (const old of all.result.sort(newest).slice(limit)) photos.delete(old.id);
      };
    });
  }
  return {
    list, save, limit,
    remove: id => store('readwrite', photos => photos.delete(id)),
    clear: () => store('readwrite', photos => photos.clear()),
  };
})();
