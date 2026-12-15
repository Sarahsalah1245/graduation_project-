import { Alert, Box, Button, CircularProgress } from '@mui/material';
import { Navigate, Route, Routes } from 'react-router';
import { useTranslation } from 'react-i18next';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { ReviewPage } from './pages/ReviewPage';
import { UsersPage } from './pages/UsersPage';
import { VerificationQueuePage } from './pages/VerificationQueuePage';
import { useMe } from './session';

/**
 * Routes: /login for signed-out visitors; for signed-in admins / (A-02), /verifications (A-03),
 * /verifications/:mechanicId (A-04) and /users (US-043). Anything else goes to the login or the dashboard.
 */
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
      <Route path="/verifications" element={admin ? <VerificationQueuePage /> : <Navigate to="/login" replace />} />
      <Route path="/verifications/:mechanicId" element={admin ? <ReviewPage /> : <Navigate to="/login" replace />} />
      <Route path="/users" element={admin ? <UsersPage /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to={admin ? '/' : '/login'} replace />} />
    </Routes>
  );
}
