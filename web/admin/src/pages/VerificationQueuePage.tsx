import { Alert, Button, Chip, CircularProgress, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { AdminLayout } from '../components/AdminLayout';
import { useApp } from '../context';
import { formatDate } from '../format';
import type { QueueItem } from '../types';

/** A-03 verification queue (S4 task 3): mechanics who submitted, oldest first (TC-VER-002). */
export function VerificationQueuePage() {
  const { t } = useTranslation();
  const { api, lang } = useApp();
  const navigate = useNavigate();
  const queue = useQuery({ queryKey: ['queue'], queryFn: () => api.get<{ queue: QueueItem[] }>('/v1/admin/verifications') });

  return (
    <AdminLayout title={t('queueTitle')} subtitle={<Typography variant="body2" color="text.secondary">{t('queueIntro')}</Typography>}>
      {queue.isPending ? (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }} role="status">
          <CircularProgress size={20} />
          <Typography>{t('loading')}</Typography>
        </Stack>
      ) : queue.isError ? (
        <Alert severity="error" action={<Button color="inherit" onClick={() => queue.refetch()}>{t('retry')}</Button>}>
          {queue.error.message || t('networkError')}
        </Alert>
      ) : queue.data.queue.length === 0 ? (
        <Alert severity="info">{t('queueEmpty')}</Alert>
      ) : (
        <TableContainer component={Paper}>
          <Table aria-label={t('queueTitle')}>
            <TableHead>
              <TableRow>
                <TableCell>{t('colName')}</TableCell>
                <TableCell>{t('colSubmitted')}</TableCell>
                <TableCell>{t('colAssistant')}</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {queue.data.queue.map((q) => (
                <TableRow key={q.mechanicId} hover data-testid={`queue-${q.mechanicId}`}>
                  <TableCell>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <span>{q.name}</span>
                      {q.resubmission && <Chip size="small" color="info" label={t('resubmission')} />}
                    </Stack>
                  </TableCell>
                  <TableCell>{formatDate(q.submittedAt, lang)}</TableCell>
                  <TableCell>
                    {q.assistantWarnings > 0 ? <Chip size="small" color="warning" label={q.assistantWarnings} /> : '0'}
                  </TableCell>
                  <TableCell align="right">
                    <Button variant="outlined" size="small" onClick={() => navigate(`/verifications/${q.mechanicId}`)}>
                      {t('review')}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </AdminLayout>
  );
}
