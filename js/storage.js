/**
 * 浏览器本地 IndexedDB 持久化存储：
 * 让用户在当前设备上通过「传照片」上传的拍立得照片、自定义名称与背面手记
 * 在刷新页面或重新打开浏览器后依然自动保留（纯本地存储，不上传服务器）。
 */

const DB_NAME = 'melbourne-christmas-tree-db';
const DB_VERSION = 1;
const STORE_PHOTOS = 'local_photos';

let dbPromise = null;

function openDB() {
    if (dbPromise) return dbPromise;
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);

    dbPromise = new Promise((resolve) => {
        try {
            const req = indexedDB.open(DB_NAME, DB_VERSION);
            req.onupgradeneeded = () => {
                const db = req.result;
                if (!db.objectStoreNames.contains(STORE_PHOTOS)) {
                    db.createObjectStore(STORE_PHOTOS, { keyPath: 'id' });
                }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => resolve(null);
        } catch {
            resolve(null);
        }
    });
    return dbPromise;
}

export async function loadSavedLocalPhotos() {
    const db = await openDB();
    if (!db) return [];
    return new Promise((resolve) => {
        try {
            const tx = db.transaction(STORE_PHOTOS, 'readonly');
            const store = tx.objectStore(STORE_PHOTOS);
            const req = store.getAll();
            req.onsuccess = () => {
                const rows = Array.isArray(req.result) ? req.result : [];
                rows.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
                resolve(rows);
            };
            req.onerror = () => resolve([]);
        } catch {
            resolve([]);
        }
    });
}

export async function saveLocalPhotoRecord(record) {
    const db = await openDB();
    if (!db || !record?.id) return false;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction(STORE_PHOTOS, 'readwrite');
            tx.objectStore(STORE_PHOTOS).put(record);
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
        } catch {
            resolve(false);
        }
    });
}

export async function updateLocalPhotoRecord(id, patch) {
    const db = await openDB();
    if (!db || !id) return false;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction(STORE_PHOTOS, 'readwrite');
            const store = tx.objectStore(STORE_PHOTOS);
            const getReq = store.get(id);
            getReq.onsuccess = () => {
                const cur = getReq.result;
                if (!cur) return;
                store.put({ ...cur, ...patch });
            };
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
        } catch {
            resolve(false);
        }
    });
}

export async function deleteLocalPhotoRecord(id) {
    const db = await openDB();
    if (!db || !id) return false;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction(STORE_PHOTOS, 'readwrite');
            tx.objectStore(STORE_PHOTOS).delete(id);
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
        } catch {
            resolve(false);
        }
    });
}
