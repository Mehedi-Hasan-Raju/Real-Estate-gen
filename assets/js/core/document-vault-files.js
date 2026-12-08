const DB_NAME = "estatepro-document-vault";
const STORE_NAME = "files";
let databasePromise;

export const VAULT_FILE_MAX_SIZE = 10 * 1024 * 1024;
export const VAULT_ALLOWED_FILE_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
];
const VAULT_ALLOWED_DRAWING_EXTENSIONS = /\.(dwg|dxf|ifc|rvt)$/i;

export function isVaultFileTypeAllowed(file) {
  return VAULT_ALLOWED_FILE_TYPES.includes(file.type) ||
    VAULT_ALLOWED_DRAWING_EXTENSIONS.test(file.name || "");
}

export function openVaultFileStore() {
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME, { keyPath: "id" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        databasePromise = null;
        reject(request.error);
      };
    });
  }
  return databasePromise;
}

export async function saveVaultFile(id, file) {
  const database = await openVaultFileStore();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put({ id, blob: file });
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

export async function getVaultFile(id) {
  const database = await openVaultFileStore();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).get(id);
    request.onsuccess = () => resolve(request.result?.blob || null);
    request.onerror = () => reject(request.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

export async function deleteVaultFile(id) {
  const database = await openVaultFileStore();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).delete(id);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

export async function closeVaultFileStore() {
  if (!databasePromise) return;
  const current = databasePromise;
  const database = await current;
  if (databasePromise === current) databasePromise = null;
  database.close();
}
