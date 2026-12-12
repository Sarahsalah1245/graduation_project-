import { Alert, Box, Button, CircularProgress } from '@mui/material';
import { Navigate, Route, Routes } from 'react-router';
import { useTranslation } from 'react-i18next';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { useMe } from './session';

/** Routes: /login for signed-out visitors, / (A-02) for signed-in admins. Anything else goes to one of them. */
export function App() {
  const { t } = useTranslation();
  const me = useMe();

  if (me.isPending) {
    return (
      <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }} role="status" aria-label={t('loading')}>
        <CircularProgress />
      </Box>
    );
  }
  if (me.isError) {
    return (
      <Box sx={{ p: 4 }}>
        <Alert
          severity="error"
          action={
            <Button color="inherit" onClick={() => me.refetch()}>
              {t('retry')}
            </Button>
          }
        >
          {t('networkError')}
        </Alert>
      </Box>
    );
  }
  const admin = me.data;
  return (
    <Routes>
      <Route path="/login" element={admin ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/" element={admin ? <DashboardPage me={admin} /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to={admin ? '/' : '/login'} replace />} />
    </Routes>
  );
}
