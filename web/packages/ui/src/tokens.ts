/**
 * Emerald design tokens, shared with the mobile app (mobile/lib/core/theme/fenak_tokens.dart) and the
 * Figma variables of file 8LRJr1CFforcN0jiD9GtHL.
 */
export const colors = {
  primary: '#087F5B', // --fenak-action-primary
  primaryPressed: '#066A4B',
  brandSubtle: '#E6F4EE', // --fenak-bg-brand-subtle
  background: '#F7F9F8', // --fenak-bg-default
  surface: '#FFFFFF', // --fenak-bg-surface
  surfaceSubtle: '#EEF2EF',
  border: '#DCE4DF', // --fenak-border-default
  textPrimary: '#17211D', // --fenak-text-primary
  textSecondary: '#65736C', // --fenak-text-secondary
  emergency: '#D92D20', // --fenak-status-emergency
  warning: '#B54708',
  info: '#175CD3',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 24, full: 999 } as const;

export type Lang = 'ar' | 'en';
export const dirOf = (lang: Lang): 'rtl' | 'ltr' => (lang === 'ar' ? 'rtl' : 'ltr');
