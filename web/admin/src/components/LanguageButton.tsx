import { Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context';

/** Switches Arabic (RTL, default) and English (LTR). The label is written in the other language. */
export function LanguageButton() {
  const { t } = useTranslation();
  const { lang, setLang } = useApp();
  const other = lang === 'ar' ? 'en' : 'ar';
  return (
    <Button variant="outlined" size="small" lang={other} onClick={() => setLang(other)}>
      {t('language')}
    </Button>
  );
}
