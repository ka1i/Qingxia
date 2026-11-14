export type CatalogView = "cards" | "categories";
export type Preferences = {
  favorites: string[];
  recent: string[];
  view: CatalogView;
};
type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};
export const preferenceKey = "qingxia.preferences.v1";
const empty: Preferences = { favorites: [], recent: [], view: "cards" };

export function createPreferenceStore(
  getStorage: () => StorageLike | undefined,
  validIds: readonly string[],
) {
  const allowed = new Set(validIds);
  const listeners = new Set<() => void>();
  let snapshot: Preferences = empty;
  let hydrated = false;
  let memoryOnly = false;
  function read(): Preferences | undefined {
    try {
      const storage = getStorage();
      if (!storage) return undefined;
      const value: unknown = JSON.parse(
        storage.getItem(preferenceKey) ?? "null",
      );
      if (!value || typeof value !== "object") return empty;
      const parsed = value as Record<string, unknown>;
      const clean = (list: unknown): string[] =>
        Array.isArray(list)
          ? [
              ...new Set(
                list.filter(
                  (id): id is string =>
                    typeof id === "string" && allowed.has(id),
                ),
              ),
            ]
          : [];
      return {
        favorites: clean(parsed.favorites),
        recent: clean(parsed.recent).slice(0, 12),
        view: parsed.view === "categories" ? "categories" : "cards",
      };
    } catch {
      return undefined;
    }
  }
  function emit(next: Preferences) {
    if (JSON.stringify(next) === JSON.stringify(snapshot)) return;
    snapshot = next;
    for (const listener of listeners) listener();
  }
  function save(next: Preferences) {
    emit(next);
    try {
      const storage = getStorage();
      if (!storage) {
        memoryOnly = true;
        return;
      }
      storage.setItem(preferenceKey, JSON.stringify(next));
      memoryOnly = false;
    } catch {
      memoryOnly = true;
      /* Preserve local changes if storage is unavailable or quota is exceeded. */
    }
  }
  const hydrate = () => {
    if (!hydrated) {
      snapshot = read() ?? snapshot;
      hydrated = true;
      // Readiness changes even when persisted preferences equal the SSR default.
      for (const listener of listeners) listener();
    }
  };
  const latest = () => (memoryOnly ? snapshot : (read() ?? snapshot));
  return {
    getSnapshot: () => snapshot,
    getServerSnapshot: () => empty,
    getHydratedSnapshot: () => hydrated,
    getServerHydratedSnapshot: () => false,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    hydrate,
    sync() {
      if (!memoryOnly) emit(read() ?? snapshot);
    },
    setView(view: CatalogView) {
      hydrate();
      if (view !== "cards" && view !== "categories") return;
      save({ ...latest(), view });
    },
    toggleFavorite(id: string) {
      hydrate();
      if (!allowed.has(id)) return;
      const base = latest();
      save({
        ...base,
        favorites: base.favorites.includes(id)
          ? base.favorites.filter((value) => value !== id)
          : [...base.favorites, id],
      });
    },
    recordVisit(id: string) {
      hydrate();
      if (!allowed.has(id)) return;
      const base = latest();
      save({
        ...base,
        recent: [id, ...base.recent.filter((value) => value !== id)].slice(
          0,
          12,
        ),
      });
    },
  };
}
