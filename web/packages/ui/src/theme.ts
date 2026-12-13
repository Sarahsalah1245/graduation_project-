import { createTheme, type Theme } from '@mui/material/styles';
import { colors, radius, type Lang, dirOf } from './tokens';

/** MUI theme from the Emerald tokens. Arabic uses Cairo, English Inter; each falls back to the other. */
export function createFenakTheme(lang: Lang): Theme {
  const fontFamily = lang === 'ar' ? 'Cairo, Inter, system-ui, sans-serif' : 'Inter, Cairo, system-ui, sans-serif';
  return createTheme({
    direction: dirOf(lang),
    palette: {
      primary: { main: colors.primary, dark: colors.primaryPressed, light: colors.brandSubtle, contrastText: '#FFFFFF' },
      error: { main: colors.emergency },
      warning: { main: colors.warning },
      info: { main: colors.info },
      success: { main: colors.primary },
      background: { default: colors.background, paper: colors.surface },
      text: { primary: colors.textPrimary, secondary: colors.textSecondary },
      divider: colors.border,
    },
    shape: { borderRadius: radius.md },
    typography: {
      fontFamily,
      h1: { fontSize: 28, fontWeight: 700, lineHeight: 1.4 },
      h2: { fontSize: 24, fontWeight: 700, lineHeight: 1.4 },
      h3: { fontSize: 20, fontWeight: 700, lineHeight: 1.4 },
      h4: { fontSize: 17, fontWeight: 700, lineHeight: 1.4 },
      body1: { fontSize: 16, lineHeight: 1.5 },
      body2: { fontSize: 14, lineHeight: 1.5 },
      button: { fontSize: 16, fontWeight: 600, textTransform: 'none', letterSpacing: 0 },
    },
    components: {
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: { root: { minHeight: 48, borderRadius: radius.md, paddingInline: 20 } },
      },
      MuiTextField: { defaultProps: { fullWidth: true } },
      MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
      MuiCard: {
        defaultProps: { variant: 'outlined' },
        styleOverrides: { root: { borderColor: colors.border, borderRadius: radius.lg } },
      },
    },
  });
}
