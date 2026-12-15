import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { todayKey } from "./dates";
import { initialState, reduce, type Action } from "./logic";
import { emptyMedia, loadMedia, saveMedia } from "./media";
import { loadState, saveState } from "./storage";
import type { AppState, MediaLibrary } from "./types";

interface StoreValue {
  ready: boolean;
  state: AppState;
  dispatch: (action: Action) => void;
  media: MediaLibrary;
  setMedia: (media: MediaLibrary) => void;
  today: string;
}

const StoreContext = createContext<StoreValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(initialState);
  const [ready, setReady] = useState(false);
  const [media, setMediaState] = useState<MediaLibrary>(emptyMedia);
  const [today, setToday] = useState(todayKey);

  useEffect(() => {
    const loaded = loadState();
    if (loaded) setState(loaded);
    setReady(true);
    void loadMedia().then(setMediaState);
  }, []);

  useEffect(() => {
    if (ready) saveState(state);
  }, [ready, state]);

  useEffect(() => {
    if (!ready) return;
    setState((current) => reduce(current, { type: "TICK", today }));
  }, [ready, today]);

  useEffect(() => {
    const sync = () => {
      const next = todayKey();
      setToday(next);
      if (document.visibilityState === "visible") {
        setState((current) => reduce(current, { type: "TICK", today: next }));
      }
    };
    document.addEventListener("visibilitychange", sync);
    const id = window.setInterval(sync, 60_000);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      window.clearInterval(id);
    };
  }, []);

  const dispatch = (action: Action) => setState((current) => reduce(current, action));

  const setMedia = (next: MediaLibrary) => {
    setMediaState(next);
    void saveMedia(next);
  };

  return <StoreContext.Provider value={{ ready, state, dispatch, media, setMedia, today }}>{children}</StoreContext.Provider>;
}

export function useApp(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("Forge 66 is not ready.");
  return value;
}
