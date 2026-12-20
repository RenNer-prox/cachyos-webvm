const DB_NAME = "cachyos-webvm";
const DB_VERSION = 1;
const STORE_NAME = "settings";
const DISK_NAME = "arch-root.img";
const DEFAULT_DISK_BYTES = 10 * 1024 * 1024 * 1024;

function openSettingsDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) request.result.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function saveSetting(key, value) {
  const db = await openSettingsDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(value, key);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
  db.close();
}
async function readSetting(key) {
  const db = await openSettingsDb();
  const value = await new Promise((resolve, reject) => {
    const request = db.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return value;
}
async function getDiskHandle(create = false) {
  if (!navigator.storage?.getDirectory) throw new Error("This browser does not support OPFS local disk storage.");
  const root = await navigator.storage.getDirectory();
  return root.getFileHandle(DISK_NAME, { create });
}
export async function requestPersistentStorage() {
  if (!navigator.storage?.persist) return { supported: false, persisted: false };
  return { supported: true, persisted: await navigator.storage.persist() };
}
export async function getStorageInfo() {
  const [estimate, persisted] = await Promise.all([
    navigator.storage?.estimate?.() ?? Promise.resolve({ quota: 0, usage: 0 }),
    navigator.storage?.persisted?.() ?? Promise.resolve(false)
  ]);
  let diskBytes = 0;
  try { diskBytes = (await (await getDiskHandle()).getFile()).size; }
  catch (error) { if (error?.name !== "NotFoundError") throw error; }
  return { quota: estimate.quota ?? 0, usage: estimate.usage ?? 0, persisted, diskBytes, opfs: Boolean(navigator.storage?.getDirectory) };
}
export async function createPersistentDisk(sizeBytes = DEFAULT_DISK_BYTES) {
  if (!Number.isSafeInteger(sizeBytes) || sizeBytes < 64 * 1024 * 1024) throw new RangeError("Disk must be at least 64 MiB.");
  const handle = await getDiskHandle(true);
  const existingBytes = (await handle.getFile()).size;
  const targetBytes = Math.max(existingBytes, sizeBytes);
  const estimate = await navigator.storage.estimate();
  const available = (estimate.quota ?? 0) - (estimate.usage ?? 0);
  const additionalBytes = targetBytes - existingBytes;
  if (available && additionalBytes > available) throw new Error(`Not enough browser storage quota to expand this disk to ${Math.ceil(targetBytes / 1024 ** 3)} GB. Free up browser storage or use a device with more available space.`);
  if (additionalBytes > 0) {
    const writable = await handle.createWritable({ keepExistingData: existingBytes > 0 });
    await writable.truncate(targetBytes);
    await writable.close();
  }
  await saveSetting("disk", { name: DISK_NAME, sizeBytes: targetBytes, createdAt: Date.now(), format: "raw" });
  return getStorageInfo();
}
export async function exportPersistentDisk() {
  const file = await (await getDiskHandle()).getFile();
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = DISK_NAME;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export async function importPersistentDisk(file) {
  if (!(file instanceof File) || !file.size) throw new TypeError("Choose a non-empty raw disk image.");
  const handle = await getDiskHandle(true);
  const writable = await handle.createWritable({ keepExistingData: false });
  await writable.write(file);
  await writable.close();
  await saveSetting("disk", { name: DISK_NAME, sizeBytes: file.size, importedAt: Date.now(), format: "raw" });
  return getStorageInfo();
}
export async function clearPersistentDisk() {
  const root = await navigator.storage.getDirectory();
  await root.removeEntry(DISK_NAME);
  await saveSetting("disk", null);
  return getStorageInfo();
}
export async function savePreferences(value) { await saveSetting("preferences", value); }
export async function loadPreferences() { return (await readSetting("preferences")) ?? null; }
