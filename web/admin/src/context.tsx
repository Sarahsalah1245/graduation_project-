import { AdminApi, FenakThemeProvider } from '@fenak/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { LANG_KEY, initialLang, setupI18n, type Lang } from './i18n';

interface AppContextValue {
  api: AdminApi;
  lang: Lang;
  setLang: (l: Lang) => void;
  /** True after the server ended the session (shown once on the login page). */
  sessionEnded: boolean;
  setSessionEnded: (v: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const v = useContext(AppContext);
  if (!v) throw new Error('useApp outside AppProviders');
  return v;
}

export function AppProviders({
  children,
  fetchImpl,
  startLang,
}: {
  children: ReactNode;
  fetchImpl?: typeof fetch;
  startLang?: Lang;
}) {
  const [lang, setLangState] = useState<Lang>(startLang ?? initialLang());
  const [sessionEnded, setSessionEnded] = useState(false);
  const langRef = useRef(lang);
  langRef.current = lang;
  // i18n is created once; a language change is applied after render (changing it during render would
  // update other components while this one renders).
  const [i18n] = useState(() => setupI18n(lang));
  useEffect(() => {
    if (i18n.language !== lang) void i18n.changeLanguage(lang);
  }, [i18n, lang]);
  const queryClient = useMemo(
    () => new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } }),
    [],
  );
  const api = useMemo(
    () =>
      new AdminApi({
        language: () => langRef.current,
        fetchImpl,
        onSessionEnded: () => {
          setSessionEnded(true);
          queryClient.setQueryData(['me'], null);
        },
      }),
    [fetchImpl, queryClient],
  );
  const setLang = (l: Lang) => {
    localStorage.setItem(LANG_KEY, l); // a display preference only; the session is never stored here
    setLangState(l);
  };
  return (
    <AppContext.Provider value={{ api, lang, setLang, sessionEnded, setSessionEnded }}>
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={queryClient}>
          <FenakThemeProvider lang={lang}>{children}</FenakThemeProvider>
        </QueryClientProvider>
      </I18nextProvider>
    </AppContext.Provider>
  );
}
