import { Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { AdminLayout } from '../components/AdminLayout';
import { useApp } from '../context';
import type { AdminMe } from '../session';
import type { Dashboard } from '../types';

/**
 * A-02 Dashboard (Figma `15:118`): the counts from `GET /v1/admin/dashboard` – mechanics waiting for
 * verification (→ A-03), new reports (S12) and resubmissions on hold (RC-04 lock).
 */
export function DashboardPage({ me }: { me: AdminMe }) {
  const { t } = useTranslation();
  const { api } = useApp();
  const navigate = useNavigate();
  const counts = useQuery({ queryKey: ['dashboard'], queryFn: () => api.get<Dashboard>('/v1/admin/dashboard') });

  return (
    <AdminLayout
      title={t('navDashboard')}
      subtitle={
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 0.5 }}>
          <Typography variant="body2" color="text.secondary">
            {t('welcome', { name: me.firstName })}
          </Typography>
          <Chip size="small" label={me.adminLevel === 'super_admin' ? t('levelSuper') : t('levelVerifier')} />
        </Stack>
      }
    >
      {me.recoveryCodesLeft <= 3 && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          {t('recoveryLow', { count: me.recoveryCodesLeft })}
        </Alert>
      )}

      {counts.isPending ? (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }} role="status">
          <CircularProgress size={20} />
          <Typography>{t('loading')}</Typography>
        </Stack>
      ) : counts.isError ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" onClick={() => counts.refetch()}>
              {t('retry')}
            </Button>
          }
        >
          {counts.error.message || t('networkError')}
        </Alert>
      ) : (
        <>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 300px))' } }}>
            <CountCard label={t('pendingVerifications')} value={counts.data.pendingVerifications} testId="count-pending" />
            <CountCard label={t('newReports')} value={counts.data.newReports} testId="count-reports" />
            {counts.data.lockedResubmissions !== undefined && (
              <CountCard label={t('lockedResubmissions')} value={counts.data.lockedResubmissions} testId="count-locked" />
            )}
          </Box>
          <Button variant="contained" sx={{ mt: 3 }} onClick={() => navigate('/verifications')}>
            {t('openQueue')}
          </Button>
        </>
      )}
      <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
        {t('dashboardNote')}
      </Typography>
    </AdminLayout>
  );
}

function CountCard({ label, value, testId }: { label: string; value: number; testId: string }) {
  return (
    <Card>
      <CardContent>
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="h1" component="p" data-testid={testId} sx={{ mt: 1 }}>
          {value.toLocaleString()}
        </Typography>
      </CardContent>
    </Card>
  );
}
