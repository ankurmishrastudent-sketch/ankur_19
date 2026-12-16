const SYNC_CHANNEL = 'am_portfolio_sync';
const SYNC_STORAGE_KEY = 'am_portfolio_sync_ts';

export function notifyPortfolioUpdated(): void {
  const stamp = String(Date.now());
  try {
    localStorage.setItem(SYNC_STORAGE_KEY, stamp);
  } catch {
    // Ignore storage quota / privacy mode failures
  }
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(SYNC_CHANNEL);
      ch.postMessage({ type: 'portfolio_updated', ts: stamp });
      ch.close();
    }
  } catch {
    // Ignore BroadcastChannel unavailability
  }
}

export function subscribePortfolioUpdates(onUpdate: () => void): () => void {
  let ch: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel(SYNC_CHANNEL);
      ch.onmessage = () => {
        onUpdate();
      };
    }
  } catch {
    ch = null;
  }

  const onStorage = (e: StorageEvent) => {
    if (e.key === SYNC_STORAGE_KEY) {
      onUpdate();
    }
  };

  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener('storage', onStorage);
    try {
      ch?.close();
    } catch {
      // Ignore close error
    }
  };
}
