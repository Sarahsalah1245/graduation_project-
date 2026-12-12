import { ApiError } from '@fenak/ui';
import { Alert, Box, Button, Card, CardContent, Link, Stack, TextField, Typography } from '@mui/material';
import { useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context';
import { LanguageButton } from '../components/LanguageButton';

const EG_MOBILE = /^01[0125]\d{8}$/;
const RECOVERY = /^[A-Za-z0-9]{4}-?[A-Za-z0-9]{4}-?[A-Za-z0-9]{4}$/;
const toLatinDigits = (s: string) => s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

/**
 * A-01 Admin login (no Figma frame): phone + password, then the authenticator code (SD-04) or a one-time
 * recovery code (IMP-08). The server answers MFA_REQUIRED after a correct password without a code; the
 * page then asks for the code and sends all three together. Tokens arrive only as HttpOnly cookies.
 */
export function LoginPage() {
  const { t } = useTranslation();
  const { api, sessionEnded, setSessionEnded } = useApp();
  const qc = useQueryClient();
  const [step, setStep] = useState<'password' | 'mfa'>('password');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [useRecovery, setUseRecovery] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const normPhone = toLatinDigits(phone).replace(/[\s-]/g, '');
  const normCode = toLatinDigits(code).trim();
  const phoneError = !normPhone ? t('required') : EG_MOBILE.test(normPhone) ? null : t('phoneInvalid');
  const passwordError = password ? null : t('required');
  const codeError = useRecovery
    ? RECOVERY.test(normCode) ? null : t('recoveryInvalid')
    : /^\d{6}$/.test(normCode) ? null : t('codeInvalid');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setShowErrors(true);
    if (phoneError || passwordError || (step === 'mfa' && codeError)) return;
    setBusy(true);
    setError(null);
    setSessionEnded(false);
    try {
      const body: Record<string, string> = { phone: normPhone, password };
      if (step === 'mfa') body[useRecovery ? 'recoveryCode' : 'mfaCode'] = normCode.toUpperCase();
      await api.post('/v1/admin/auth/login', body, { renew: false });
      await qc.invalidateQueries({ queryKey: ['me'] });
    } catch (err) {
      if (err instanceof ApiError && err.code === 'MFA_REQUIRED') {
        setStep('mfa');
        setShowErrors(false);
      } else if (err instanceof ApiError) {
        setError(err.isNetwork ? t('networkError') : err.message);
        if (step === 'mfa') setCode('');
      } else {
        setError(t('networkError'));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2 }}>
      <Card sx={{ width: '100%', maxWidth: 440 }}>
        <CardContent sx={{ p: 4 }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h2" color="primary" component="p">
              {t('appName')}
            </Typography>
            <LanguageButton />
          </Stack>
          <Typography variant="h3" component="h1">
            {step === 'password' ? t('loginTitle') : t('mfaTitle')}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 3 }}>
            {step === 'password' ? t('loginSubtitle') : t('mfaSubtitle')}
          </Typography>
          {sessionEnded && !error && (
            <Alert severity="info" sx={{ mb: 2 }}>
              {t('sessionEnded')}
            </Alert>
          )}
          {error && (
            <Alert severity="error" sx={{ mb: 2 }} role="alert">
              {error}
            </Alert>
          )}
          <Stack component="form" noValidate spacing={2} onSubmit={submit}>
            {step === 'password' ? (
              <>
                <TextField
                  label={t('phone')}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoComplete="username"
                  inputMode="tel"
                  slotProps={{ htmlInput: { dir: 'ltr' } }}
                  error={showErrors && !!phoneError}
                  helperText={showErrors ? phoneError : undefined}
                  autoFocus
                />
                <TextField
                  label={t('password')}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  slotProps={{ htmlInput: { dir: 'ltr' } }}
                  error={showErrors && !!passwordError}
                  helperText={showErrors ? passwordError : undefined}
                />
              </>
            ) : (
              <>
                <TextField
                  key={useRecovery ? 'recovery' : 'totp'}
                  label={useRecovery ? t('recoveryCode') : t('mfaCode')}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  autoComplete="one-time-code"
                  inputMode={useRecovery ? 'text' : 'numeric'}
                  slotProps={{ htmlInput: { dir: 'ltr', maxLength: useRecovery ? 14 : 6 } }}
                  error={showErrors && !!codeError}
                  helperText={showErrors ? codeError : useRecovery ? t('recoveryHint') : undefined}
                  autoFocus
                />
                <Link
                  component="button"
                  type="button"
                  variant="body2"
                  onClick={() => {
                    setUseRecovery(!useRecovery);
                    setCode('');
                    setShowErrors(false);
                  }}
                  sx={{ alignSelf: 'flex-start', minHeight: 44 }}
                >
                  {useRecovery ? t('useAuthenticator') : t('useRecovery')}
                </Link>
              </>
            )}
            <Button type="submit" variant="contained" size="large" disabled={busy}>
              {step === 'password' ? t('next') : t('signIn')}
            </Button>
            {step === 'mfa' && (
              <Button
                type="button"
                onClick={() => {
                  setStep('password');
                  setCode('');
                  setError(null);
                }}
              >
                {t('back')}
              </Button>
            )}
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
