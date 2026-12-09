// Receipt vault: images + metadata in IndexedDB, plus image compression and local OCR (Tesseract, bundled, no network).
const DB = 'sous-receipts', STORE = 'receipts';
let dbp = null;
export const vaultAvailable = () => typeof indexedDB !== 'undefined';

function open() {
  if (!vaultAvailable()) return Promise.reject(new Error('no-idb'));
  dbp ||= new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { const s = r.result.createObjectStore(STORE, { keyPath: 'id' }); s.createIndex('expenseId', 'expenseId'); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
const tx = async (mode, fn) => {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction(STORE, mode); const s = t.objectStore(STORE);
    let out; const req = fn(s); if (req) req.onsuccess = () => { out = req.result; };
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  });
};
export const putReceipt = (r) => tx('readwrite', (s) => s.put(r));
export const getReceipt = (id) => tx('readonly', (s) => s.get(id));
export const allReceipts = () => tx('readonly', (s) => s.getAll()).then((x) => x || []);
export const deleteReceipt = (id) => tx('readwrite', (s) => s.delete(id));
export const clearReceipts = () => tx('readwrite', (s) => s.clear());

export const QUALITY = { low: { max: 900, q: 0.6 }, medium: { max: 1280, q: 0.72 }, high: { max: 1800, q: 0.85 } };

/** Downscale + re-encode a photo to JPEG. Returns {blob, width, height}. */
export async function compressImage(file, level = 'medium') {
  const { max, q } = QUALITY[level] || QUALITY.medium;
  const bmp = await loadBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(bmp, 0, 0, w, h);
  if (bmp.close) bmp.close();
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', q));
  if (!blob) throw new Error('encode');
  return { blob, width: w, height: h };
}
async function loadBitmap(file) {
  if (typeof createImageBitmap === 'function') {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { /* fall through (older iOS) */ }
  }
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); res(img); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('decode')); };
    img.src = url;
  });
}

// ---------- OCR ----------
let tessLoad = null;
const base = new URL('../vendor/tesseract/', import.meta.url).href;
function loadTesseract() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  tessLoad ||= new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = `${base}tesseract.min.js`;
    s.onload = () => res(window.Tesseract); s.onerror = () => { tessLoad = null; rej(new Error('ocr-load')); };
    document.head.appendChild(s);
  });
  return tessLoad;
}
/** Runs OCR on a Blob. onProgress(0..1, label). Everything is loaded from this site; nothing is uploaded. */
export async function ocr(blob, langs = 'fra+eng', onProgress = () => {}) {
  const T = await loadTesseract();
  const simd = await hasSimd();
  const worker = await T.createWorker(langs, 1, {
    workerPath: `${base}worker.min.js`,
    corePath: `${base}${simd ? 'tesseract-core-simd-lstm.wasm.js' : 'tesseract-core-lstm.wasm.js'}`,
    langPath: `${base}lang`,
    gzip: true,
    workerBlobURL: false,
    logger: (m) => { if (m.status) onProgress(m.progress || 0, m.status); },
  });
  try {
    const { data } = await worker.recognize(blob);
    return data.text || '';
  } finally { await worker.terminate(); }
}
export async function hasSimd() {
  try {
    return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));
  } catch { return false; }
}

// ---------- backup helpers ----------
export const blobToDataURL = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
export const dataURLToBlob = (url) => { const [h, b] = String(url).split(','); const mime = /data:([^;]+)/.exec(h)?.[1] || 'image/jpeg'; const bin = atob(b); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: mime }); };
export async function storageInfo() {
  try { const e = await navigator.storage.estimate(); return { usage: e.usage || 0, quota: e.quota || 0 }; } catch { return null; }
}
