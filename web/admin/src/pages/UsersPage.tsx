import {
  Alert,
  Button,
  Chip,
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  Pagination,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { AdminLayout } from '../components/AdminLayout';
import { useApp } from '../context';
import { formatDate, localPhone } from '../format';
import type { UserPage } from '../types';

/**
 * US-043 (moved to S4 by the register): list and search users by name or mobile, filter by role and
 * verification status, 20 per page. Details only; account actions (A-06) arrive with S9 (RC-11).
 * A mechanic row opens A-04.
 */
export function UsersPage() {
  const { t } = useTranslation();
  const { api, lang } = useApp();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [filters, setFilters] = useState({ q: '', role: '', verification: '', page: 1 });

  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.role) params.set('role', filters.role);
  if (filters.verification) params.set('verification', filters.verification);
  if (filters.page > 1) params.set('page', String(filters.page));
  const qs = params.toString();
  const users = useQuery({
    queryKey: ['users', qs],
    queryFn: () => api.get<UserPage>(`/v1/admin/users${qs ? `?${qs}` : ''}`),
    placeholderData: keepPreviousData,
  });

  const search = (e: FormEvent) => {
    e.preventDefault();
    setFilters({ ...filters, q: text.trim(), page: 1 });
  };

  return (
    <AdminLayout title={t('usersTitle')} subtitle={<Typography variant="body2" color="text.secondary">{t('usersIntro')}</Typography>}>
      <Stack component="form" role="search" onSubmit={search} direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 3 }}>
        <TextField label={t('searchLabel')} value={text} onChange={(e) => setText(e.target.value)} slotProps={{ htmlInput: { maxLength: 60 } }} sx={{ flex: 1 }} />
        <FormControl sx={{ minWidth: 160 }}>
          <InputLabel id="role-filter">{t('colRole')}</InputLabel>
          <Select labelId="role-filter" label={t('colRole')} value={filters.role} onChange={(e) => setFilters({ ...filters, role: e.target.value, page: 1 })}>
            <MenuItem value="">{t('all')}</MenuItem>
            {['customer', 'mechanic', 'vendor', 'admin'].map((r) => (
              <MenuItem key={r} value={r}>
                {t(`role_${r}`)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl sx={{ minWidth: 160 }}>
          <InputLabel id="verification-filter">{t('colVerification')}</InputLabel>
          <Select
            labelId="verification-filter"
            label={t('colVerification')}
            value={filters.verification}
            onChange={(e) => setFilters({ ...filters, verification: e.target.value, page: 1 })}
          >
            <MenuItem value="">{t('all')}</MenuItem>
            <MenuItem value="pending">{t('statusPending')}</MenuItem>
            <MenuItem value="verified">{t('statusVerified')}</MenuItem>
            <MenuItem value="rejected">{t('statusRejected')}</MenuItem>
          </Select>
        </FormControl>
        <Button type="submit" variant="contained">
          {t('search')}
        </Button>
      </Stack>

      {users.isPending ? (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }} role="status">
          <CircularProgress size={20} />
          <Typography>{t('loading')}</Typography>
        </Stack>
      ) : users.isError ? (
        <Alert severity="error" action={<Button color="inherit" onClick={() => users.refetch()}>{t('retry')}</Button>}>
          {users.error.message || t('networkError')}
        </Alert>
      ) : users.data.users.length === 0 ? (
        <Alert severity="info">{t('usersEmpty')}</Alert>
      ) : (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }} data-testid="users-total">
            {t('usersTotal', { count: users.data.total })}
          </Typography>
          <TableContainer component={Paper}>
            <Table aria-label={t('usersTitle')}>
              <TableHead>
                <TableRow>
                  <TableCell>{t('colName')}</TableCell>
                  <TableCell>{t('colRole')}</TableCell>
                  <TableCell>{t('colPhone')}</TableCell>
                  <TableCell>{t('colStatus')}</TableCell>
                  <TableCell>{t('colVerification')}</TableCell>
                  <TableCell>{t('colRegistered')}</TableCell>
                  <TableCell />
                </TableRow>
              </TableHead>
              <TableBody>
                {users.data.users.map((u) => (
                  <TableRow key={u.id} hover data-testid={`user-${u.id}`}>
                    <TableCell>
                      {u.firstName} {u.lastName}
                    </TableCell>
                    <TableCell>{t(`role_${u.role}`)}</TableCell>
                    <TableCell>
                      <bdi dir="ltr">{localPhone(u.phone)}</bdi>
                    </TableCell>
                    <TableCell>
                      <Chip size="small" variant="outlined" color={u.accountStatus === 'active' ? 'success' : 'warning'} label={t(`account_${u.accountStatus}`)} />
                    </TableCell>
                    <TableCell>
                      {u.verificationStatus ? (
                        <Stack direction="row" spacing={0.5}>
                          <span>{t(u.verificationStatus === 'pending' ? 'statusPending' : u.verificationStatus === 'verified' ? 'statusVerified' : 'statusRejected')}</span>
                          {u.resubmissionLocked && <Chip size="small" color="warning" label={t('locked')} />}
                        </Stack>
                      ) : (
                        '–'
                      )}
                    </TableCell>
                    <TableCell>{formatDate(u.createdAt, lang)}</TableCell>
                    <TableCell align="right">
                      {u.role === 'mechanic' && (
                        <Button size="small" variant="outlined" onClick={() => navigate(`/verifications/${u.id}`)}>
                          {t('review')}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {users.data.total > users.data.pageSize && (
            <Pagination
              sx={{ mt: 2 }}
              count={Math.ceil(users.data.total / users.data.pageSize)}
              page={filters.page}
              onChange={(_, page) => setFilters({ ...filters, page })}
            />
          )}
        </>
      )}
    </AdminLayout>
  );
}
