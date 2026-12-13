import DashboardOutlined from '@mui/icons-material/DashboardOutlined';
import FactCheckOutlined from '@mui/icons-material/FactCheckOutlined';
import FlagOutlined from '@mui/icons-material/FlagOutlined';
import LogoutRounded from '@mui/icons-material/LogoutRounded';
import PeopleOutlined from '@mui/icons-material/PeopleOutlined';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageButton } from '../components/LanguageButton';
import { useApp } from '../context';
import { useLogout, type AdminMe } from '../session';

interface Dashboard {
  pendingVerifications: number;
  newReports: number;
}

/**
 * A-02 Dashboard shell (Figma `15:118`): sidebar per register IA-01 (Dashboard, Verification, Users,
 * Reports; start side, so on the right in Arabic) and the counts from `GET /v1/admin/dashboard`.
 * Verification (A-03 / A-04) arrives in S4A; Users and Reports in S12.
 */
export function DashboardPage({ me }: { me: AdminMe }) {
  const { t } = useTranslation();
  const { api } = useApp();
  const logout = useLogout();
  const counts = useQuery({ queryKey: ['dashboard'], queryFn: () => api.get<Dashboard>('/v1/admin/dashboard') });

  const nav: { label: string; icon: ReactNode; active?: boolean }[] = [
    { label: t('navDashboard'), icon: <DashboardOutlined />, active: true },
    { label: t('navVerification'), icon: <FactCheckOutlined /> },
    { label: t('navUsers'), icon: <PeopleOutlined /> },
    { label: t('navReports'), icon: <FlagOutlined /> },
  ];

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Box
        component="nav"
        aria-label={t('adminTitle')}
        sx={{ width: 248, flexShrink: 0, bgcolor: 'background.paper', borderInlineEnd: 1, borderColor: 'divider', p: 2 }}
      >
        <Typography variant="h2" color="primary" component="p" sx={{ px: 1, mb: 3 }}>
          {t('appName')}
        </Typography>
        <List disablePadding>
          {nav.map((item) => (
            <ListItemButton
              key={item.label}
              selected={item.active}
              disabled={!item.active}
              aria-current={item.active ? 'page' : undefined}
              sx={{ borderRadius: 1.5, mb: 0.5, minHeight: 48 }}
            >
              <ListItemIcon sx={{ minWidth: 40, color: item.active ? 'primary.main' : undefined }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} secondary={item.active ? undefined : t('comingLater')} />
            </ListItemButton>
          ))}
        </List>
      </Box>

      <Box component="main" sx={{ flex: 1, p: { xs: 2, md: 4 } }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3, gap: 2 }}>
          <Box>
            <Typography variant="h2" component="h1">
              {t('navDashboard')}
            </Typography>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 0.5 }}>
              <Typography variant="body2" color="text.secondary">
                {t('welcome', { name: me.firstName })}
              </Typography>
              <Chip size="small" label={me.adminLevel === 'super_admin' ? t('levelSuper') : t('levelVerifier')} />
            </Stack>
          </Box>
          <Stack direction="row" spacing={1}>
            <LanguageButton />
            <Button variant="outlined" startIcon={<LogoutRounded />} onClick={logout}>
              {t('logout')}
            </Button>
          </Stack>
        </Stack>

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
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 320px))' } }}>
            <CountCard label={t('pendingVerifications')} value={counts.data.pendingVerifications} testId="count-pending" />
            <CountCard label={t('newReports')} value={counts.data.newReports} testId="count-reports" />
          </Box>
        )}
        <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
          {t('dashboardNote')}
        </Typography>
      </Box>
    </Box>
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
