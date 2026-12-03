export const TAB_TIME_PREFIX = "tabTime:";

export function tabTimeKey(tabId, event) {
  return `${TAB_TIME_PREFIX}${tabId}:${event}`;
}

export function recordTabTiming(tabId, change, tab) {
  const loaded = change.status === "complete" && !tab.discarded;
  if (change.discarded === undefined && !loaded) return;
  const now = Date.now();
  const times = {};
  const suspendedKey = tabTimeKey(tabId, "suspended");
  if (change.discarded === true) times[suspendedKey] = now;
  if (loaded) {
    times[tabTimeKey(tabId, "loaded")] = now;
  }
  if (change.discarded === false) chrome.storage.session.remove(suspendedKey);
  if (Object.keys(times).length) return chrome.storage.session.set(times);
}

export function clearTabTiming(tabId) {
  return chrome.storage.session.remove([
    tabTimeKey(tabId, "suspended"),
    tabTimeKey(tabId, "loaded"),
  ]);
}

export function getTabTiming(tab, times) {
  const suspendedAt = times[tabTimeKey(tab.id, "suspended")];
  if (tab.discarded && suspendedAt != null) {
    return { timestamp: suspendedAt, label: "Suspensa desde", prefix: "Susp. " };
  }

  const loadedAt = times[tabTimeKey(tab.id, "loaded")];
  if (loadedAt != null) {
    return { timestamp: loadedAt, label: "Último carregamento", prefix: "" };
  }
  if (tab.lastAccessed != null) {
    return { timestamp: tab.lastAccessed, label: "Último acesso", prefix: "" };
  }
  return null;
}

export function formatElapsed(timestamp, now) {
  const minutes = Math.max(0, Math.floor((now - timestamp) / 60_000));
  if (minutes === 0) return "<1 min";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h`;
  return `${Math.floor(hours / 24)} d`;
}
