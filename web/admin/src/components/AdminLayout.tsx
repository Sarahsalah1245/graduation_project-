import DashboardOutlined from '@mui/icons-material/DashboardOutlined';
import FactCheckOutlined from '@mui/icons-material/FactCheckOutlined';
import FlagOutlined from '@mui/icons-material/FlagOutlined';
import LogoutRounded from '@mui/icons-material/LogoutRounded';
import PeopleOutlined from '@mui/icons-material/PeopleOutlined';
import { Box, Button, List, ListItemButton, ListItemIcon, ListItemText, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { useLogout } from '../session';
import { LanguageButton } from './LanguageButton';

/**
 * Admin shell (Figma `15:118`): sidebar per register IA-01 (Dashboard, Verification, Users, Reports; on the
 * start side, so on the right in Arabic), page title, language switch and logout. Reports arrive in S12.
 */
export function AdminLayout({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children: ReactNode }) {
  const { t } = useTranslation();
  const logout = useLogout();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const nav: { label: string; icon: ReactNode; to?: string; active: boolean }[] = [
    { label: t('navDashboard'), icon: <DashboardOutlined />, to: '/', active: pathname === '/' },
    { label: t('navVerification'), icon: <FactCheckOutlined />, to: '/verifications', active: pathname.startsWith('/verifications') },
    { label: t('navUsers'), icon: <PeopleOutlined />, to: '/users', active: pathname.startsWith('/users') },
    { label: t('navReports'), icon: <FlagOutlined />, active: false },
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
              disabled={!item.to}
              aria-current={item.active ? 'page' : undefined}
              onClick={item.to ? () => navigate(item.to!) : undefined}
              sx={{ borderRadius: 1.5, mb: 0.5, minHeight: 48 }}
            >
              <ListItemIcon sx={{ minWidth: 40, color: item.active ? 'primary.main' : undefined }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} secondary={item.to ? undefined : t('comingLater')} />
            </ListItemButton>
          ))}
        </List>
      </Box>

      <Box component="main" sx={{ flex: 1, minWidth: 0, p: { xs: 2, md: 4 } }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3, gap: 2 }}>
          <Box>
            <Typography variant="h2" component="h1">
              {title}
            </Typography>
            {subtitle}
          </Box>
          <Stack direction="row" spacing={1}>
            <LanguageButton />
            <Button variant="outlined" startIcon={<LogoutRounded />} onClick={logout}>
              {t('logout')}
            </Button>
          </Stack>
        </Stack>
        {children}
      </Box>
    </Box>
  );
}
