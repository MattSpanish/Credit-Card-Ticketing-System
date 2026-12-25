// Per-tool independent Save Directory settings (localStorage names + IndexedDB directory handles)

export const PDF_TOOL_CONFIGS = {
  'close-account-pdf': {
    id: 'close-account-pdf',
    label: 'Close Account PDF',
    storageKey: 'close_account_save_folder_name'
  },
  'corvia-cancellation-pdf': {
    id: 'corvia-cancellation-pdf',
    label: 'Corvia Cancellation PDF',
    storageKey: 'corvia_cancellation_save_folder_name'
  },
  'patel-processing-pdf': {
    id: 'patel-processing-pdf',
    label: 'TID Creation PDF',
    storageKey: 'patel_processing_save_folder_name'
  },
  'buypass-pdf': {
    id: 'buypass-pdf',
    label: 'Buypass PDF',
    storageKey: 'buypass_pdf_save_folder_name'
  }
};

const IDB_NAME = 'cc_tool_folder_handles_v1';
const IDB_STORE = 'handles';
const IDB_VERSION = 1;

function openHandleDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Reads each tool's independent saved folder label from localStorage.
 */
export function getInitialSavedFolderNames() {
  const result = {};
  Object.values(PDF_TOOL_CONFIGS).forEach((cfg) => {
    try {
      result[cfg.id] = (typeof localStorage !== 'undefined' && localStorage.getItem(cfg.storageKey)) || '';
    } catch (_) {
      result[cfg.id] = '';
    }
  });
  return result;
}

export function persistToolFolderName(toolId, folderName) {
  const cfg = PDF_TOOL_CONFIGS[toolId];
  if (!cfg || typeof localStorage === 'undefined') return;
  try {
    if (folderName) {
      localStorage.setItem(cfg.storageKey, folderName);
    } else {
      localStorage.removeItem(cfg.storageKey);
    }
  } catch (err) {
    console.warn('Could not persist folder name to localStorage:', err);
  }
}

/**
 * Loads persisted FileSystemDirectoryHandle objects per tool from IndexedDB.
 */
export async function loadAllToolDirectoryHandles() {
  const handles = {};
  try {
    const db = await openHandleDb();
    if (!db) return handles;

    await Promise.all(
      Object.keys(PDF_TOOL_CONFIGS).map(
        (toolId) =>
          new Promise((resolve) => {
            try {
              const tx = db.transaction(IDB_STORE, 'readonly');
              const store = tx.objectStore(IDB_STORE);
              const req = store.get(toolId);
              req.onsuccess = () => {
                if (req.result) handles[toolId] = req.result;
                resolve();
              };
              req.onerror = () => resolve();
            } catch (_) {
              resolve();
            }
          })
      )
    );
    db.close();
  } catch (err) {
    console.warn('Could not restore directory handles from IndexedDB:', err);
  }
  return handles;
}

export async function persistToolDirectoryHandle(toolId, handle) {
  if (!PDF_TOOL_CONFIGS[toolId]) return;
  try {
    const db = await openHandleDb();
    if (!db) return;

    await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      if (handle) {
        store.put(handle, toolId);
      } else {
        store.delete(toolId);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch (err) {
    console.warn('Could not persist directory handle to IndexedDB:', err);
  }
}
