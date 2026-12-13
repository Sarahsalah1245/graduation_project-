import createCache, { type EmotionCache } from '@emotion/cache';
import { CacheProvider } from '@emotion/react';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { useEffect, useMemo, type ReactNode } from 'react';
import { prefixer } from 'stylis';
import rtlPlugin from 'stylis-plugin-rtl';
import { createFenakTheme } from './theme';
import { dirOf, type Lang } from './tokens';

const caches: Partial<Record<'rtl' | 'ltr', EmotionCache>> = {};
function cacheFor(dir: 'rtl' | 'ltr'): EmotionCache {
  return (caches[dir] ??=
    dir === 'rtl'
      ? createCache({ key: 'fenak-rtl', stylisPlugins: [prefixer, rtlPlugin] })
      : createCache({ key: 'fenak-ltr', stylisPlugins: [prefixer] }));
}

/**
 * Theme + direction for the whole page: Arabic is right-to-left (default, NFR-010), English left-to-right.
 * Sets <html lang dir> so screen readers and the browser use the right language and direction.
 */
export function FenakThemeProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const dir = dirOf(lang);
  const theme = useMemo(() => createFenakTheme(lang), [lang]);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);
  return (
    <CacheProvider value={cacheFor(dir)}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </CacheProvider>
  );
}
