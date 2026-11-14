"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useLayoutEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { getTool, tools } from "@/lib/toolbox-data";
import {
  createPreferenceStore,
  preferenceKey,
} from "@/lib/toolbox-preferences";

type Store = ReturnType<typeof createPreferenceStore>;
const Context = createContext<Store | null>(null);
export function ToolboxPreferencesProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [announcement, setAnnouncement] = useState("");
  const [store] = useState(() =>
    createPreferenceStore(
      () => window.localStorage,
      tools.map((tool) => tool.id),
    ),
  );
  useLayoutEffect(() => {
    store.hydrate();
  }, [store]);
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === preferenceKey || event.key === null) store.sync();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [store]);
  return (
    <Context
      value={{
        ...store,
        toggleFavorite(id: string) {
          store.toggleFavorite(id);
          const tool = getTool(id);
          if (tool)
            setAnnouncement(
              `${store.getSnapshot().favorites.includes(id) ? "已收藏" : "已取消收藏"}${tool.name}`,
            );
        },
      }}
    >
      {children}
      <span role="status" aria-atomic="true" className="sr-only">
        {announcement}
      </span>
    </Context>
  );
}
export function useToolboxPreferences() {
  const store = useContext(Context);
  if (!store) throw new Error("ToolboxPreferencesProvider is required");
  const preferences = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  );
  const hydrated = useSyncExternalStore(
    store.subscribe,
    store.getHydratedSnapshot,
    store.getServerHydratedSnapshot,
  );
  return {
    ...preferences,
    hydrated,
    toggleFavorite: store.toggleFavorite,
    recordVisit: store.recordVisit,
    setView: store.setView,
  };
}
