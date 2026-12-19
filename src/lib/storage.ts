const fallback = new Map<string, string>();

export const safeStorage = {
  getItem(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return fallback.get(key) ?? null;
    }
  },
  setItem(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
      fallback.set(key, value);
    }
  },
  removeItem(key: string) {
    try {
      localStorage.removeItem(key);
    } catch {
      fallback.delete(key);
    }
  },
};

export function storageWorks() {
  try {
    const probe = '__brakebuy_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

export async function askForPersistence() {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch {
    return false;
  }
  return false;
}

export async function isPersisted() {
  try {
    if (navigator.storage?.persisted) return await navigator.storage.persisted();
  } catch {
    return false;
  }
  return false;
}
