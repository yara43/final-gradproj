import { isSameSite, parseHttpUrl } from '../engine/formDestinations.js';

function compareSites(origin, url) {
  const from = parseHttpUrl(origin);
  const to = parseHttpUrl(url);
  if (!from || !to || from.hostname === to.hostname) return null;
  const normalizedFrom = new URL(from.origin);
  normalizedFrom.protocol = to.protocol;
  return isSameSite(normalizedFrom, to) ? null : { from: from.hostname, to: to.hostname };
}

// Serialize writes per tab so a destination scan cannot replace the departure snapshot.
export function createTabnabbingTracker(storage) {
  const pending = new Map();
  const key = tabId => `tabnabbing_${tabId}`;

  function update(tabId, change) {
    const id = key(tabId);
    const task = (pending.get(tabId) ?? Promise.resolve()).catch(() => {}).then(async () => {
      const state = (await storage.get(id))[id] ?? {};
      const next = change(state);
      if (next === null) {
        await storage.remove(id);
      } else if (next !== state) {
        await storage.set({ [id]: next });
      }
      return next;
    });
    pending.set(tabId, task);
    const clear = () => {
      if (pending.get(tabId) === task) pending.delete(tabId);
    };
    task.then(clear, clear);
    return task;
  }

  function leave(tabId, url) {
    return update(tabId, state => {
      const origin = parseHttpUrl(url)?.origin ?? state.visibleOrigin;
      return origin && !state.awayOrigin ? { ...state, awayOrigin: origin } : state;
    });
  }

  function observe(tabId, { url, active, clientRedirect = false, userNavigation = false }) {
    const observedAt = Date.now();
    return update(tabId, state => {
      const origin = parseHttpUrl(url)?.origin;
      if (!origin) return { ...state, advisory: null };
      if (active && state.awayOrigin) return state; // Activation owns the return comparison.
      if (active) {
        return { visibleOrigin: origin, advisory: state.advisory?.url === url ? state.advisory : null };
      }
      const change = !userNavigation && compareSites(state.awayOrigin ?? state.visibleOrigin, url);
      return {
        ...state,
        advisory: change ? { ...change, url, observedAt, observedAway: Boolean(state.awayOrigin), clientRedirect } : null
      };
    });
  }

  function returnTo(tabId, url) {
    const observedAt = Date.now();
    return update(tabId, state => {
      const origin = parseHttpUrl(url)?.origin;
      const change = compareSites(state.awayOrigin, url);
      return {
        visibleOrigin: origin,
        advisory: change ? { ...change, url, observedAway: true,
          observedAt: state.advisory?.url === url ? state.advisory.observedAt ?? observedAt : observedAt } :
          state.advisory?.url === url ? state.advisory : null
      };
    });
  }

  return {
    leave,
    observe,
    returnTo,
    read: tabId => update(tabId, state => state).then(state => state.advisory),
    remove: tabId => update(tabId, () => null)
  };
}
