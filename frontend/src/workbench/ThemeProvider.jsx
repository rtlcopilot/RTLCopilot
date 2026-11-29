import React, {
  createContext,
  useContext,
  useState,
  useLayoutEffect,
  useCallback,
} from "react";
import { readPreferences, writePreferences } from "./preferences.mjs";
import { setLegacyTheme } from "../constants";
const Context = createContext(null);
const storage = () => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};
export default function ThemeProvider({ children }) {
  const [preferences, setPreferences] = useState(() => {
    const p = readPreferences(storage());
    setLegacyTheme(p.theme);
    return p;
  });
  const updatePreferences = useCallback(
    (patch) =>
      setPreferences((previous) => {
        const next = { ...previous, ...patch };
        setLegacyTheme(next.theme);
        return next;
      }),
    [],
  );
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = preferences.theme;
    document.documentElement.style.colorScheme = preferences.theme;
    writePreferences(storage(), preferences);
  }, [preferences]);
  return (
    <Context.Provider
      value={{
        theme: preferences.theme,
        setTheme: (theme) => updatePreferences({ theme }),
        preferences,
        updatePreferences,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export const useWorkbenchTheme = () => useContext(Context);
