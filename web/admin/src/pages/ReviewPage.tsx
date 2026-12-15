import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  FormGroup,
  FormHelperText,
  FormLabel,
  InputLabel,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { ApiError } from '@fenak/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { AdminLayout } from '../components/AdminLayout';
import { useApp } from '../context';
import { formatDate, localPhone } from '../format';
import type { AiFindings, DocType, Review, ReviewDocument } from '../types';

const CHECKS = [
  'idReadableNotExpired',
  'nationalIdConsistent',
  'nameMatchesProfile',
  'selfieMatchesId',
  'noDuplicateDocument',
  'noUnresolvedTamperingWarning',
] as const;
const NEEDS_DOCS = new Set(['unreadable_blurry', 'expired', 'name_mismatch', 'face_mismatch']);
const LOCKING = new Set(['suspected_tampering', 'duplicate_document']);

/**
 * A-04 review (S4 task 3, RC-04): profile, documents opened only through the document service
 * (`GET /v1/admin/documents/:id`, integrity-checked and logged), the assistant's advisory findings
 * (GAP-43: they never pre-select a decision), the RC-04 checklist, approve or reject with a fixed reason
 * and the documents to upload again, each behind a confirmation; unlock after a tampering or duplicate
 * rejection; and the decision history (GAP-10).
 */
export function ReviewPage() {
  const { t } = useTranslation();
  const { api, lang } = useApp();
  const { mechanicId = '' } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const review = useQuery({ queryKey: ['review', mechanicId], queryFn: () => api.get<Review>(`/v1/admin/verifications/${mechanicId}`) });
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = async (message: string) => {
    setNotice(message);
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['review', mechanicId] }),
      qc.invalidateQueries({ queryKey: ['queue'] }),
      qc.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);
  };

  const r = review.data;
  const name = r ? `${r.profile.firstName} ${r.profile.lastName}` : t('reviewTitle');
  const status = r ? statusChip(t, r) : null;

  return (
    <AdminLayout
      title={name}
      subtitle={
        <Button size="small" startIcon={<ArrowBackRounded sx={{ transform: lang === 'ar' ? 'scaleX(-1)' : undefined }} />} onClick={() => navigate('/verifications')} sx={{ mt: 0.5 }}>
          {t('backToQueue')}
        </Button>
      }
    >
      {review.isPending ? (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }} role="status">
          <CircularProgress size={20} />
          <Typography>{t('loading')}</Typography>
        </Stack>
      ) : review.isError ? (
        <Alert severity="error" action={<Button color="inherit" onClick={() => review.refetch()}>{t('retry')}</Button>}>
          {review.error.message || t('networkError')}
        </Alert>
      ) : (
        <Stack spacing={3}>
          {notice && (
            <Alert severity="success" onClose={() => setNotice(null)}>
              {notice}
            </Alert>
          )}
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            {status}
            {r!.resubmissionLocked && <Chip color="warning" label={t('locked')} />}
            <Typography variant="body2" color="text.secondary">
              {t('attempts', { used: r!.resubmissionCount, max: r!.maxResubmissions })}
            </Typography>
          </Stack>

          <Section title={t('profile')}>
            <Box component="dl" sx={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', columnGap: 3, rowGap: 1, m: 0 }}>
              <Term label={t('colPhone')}>
                <bdi dir="ltr">{localPhone(r!.profile.phone)}</bdi>
              </Term>
              <Term label={t('registeredAt')}>{formatDate(r!.profile.registeredAt, lang)}</Term>
              <Term label={t('colSubmitted')}>{r!.submittedAt ? formatDate(r!.submittedAt, lang) : t('notSubmitted')}</Term>
              <Term label={t('carMakes')}>{r!.profile.carMakes.length ? r!.profile.carMakes.join('، ') : t('none')}</Term>
            </Box>
          </Section>

          <Section title={t('documents')}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              {r!.identityOption === 'licence' ? t('identityLicence') : r!.identityOption === 'id_card' ? t('identityIdCard') : null}
            </Typography>
            {r!.missing.length > 0 && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                {t('missingDocs', { docs: r!.missing.map((d) => t(`doc_${d}`)).join('، ') })}
              </Alert>
            )}
            <Alert severity="info" variant="outlined" sx={{ mb: 2 }}>
              {t('assistantNote')}
            </Alert>
            <Stack spacing={2}>
              {r!.documents.map((d) => (
                <DocumentRow key={d.id} doc={d} failed={r!.failedDocTypes.includes(d.docType)} />
              ))}
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
              {t('documentViewerNote')}
            </Typography>
          </Section>

          {r!.verificationStatus === 'pending' && r!.submittedAt && (
            <Decision review={r!} onDone={() => refresh(t('decisionSaved'))} />
          )}
          {r!.verificationStatus === 'rejected' && r!.resubmissionLocked && (
            <Unlock mechanicId={r!.mechanicId} onDone={() => refresh(t('unlocked'))} />
          )}

          <Section title={t('historyTitle')}>
            {r!.history.length === 0 ? (
              <Typography color="text.secondary">{t('historyEmpty')}</Typography>
            ) : (
              <List dense disablePadding data-testid="history">
                {r!.history.map((h, i) => (
                  <ListItem key={i} disableGutters divider={i < r!.history.length - 1}>
                    <ListItemText
                      primary={[
                        t(`decided_${h.decision}`),
                        h.rejectionCode ? t(`reason_${h.rejectionCode}`) : null,
                        h.failedDocTypes.length ? h.failedDocTypes.map((d) => t(`doc_${d}`)).join('، ') : null,
                        h.locked ? t('locked') : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                      secondary={[formatDate(h.decidedAt, lang), h.admin ? t('by', { name: h.admin }) : null, h.note ? `“${h.note}”` : null]
                        .filter(Boolean)
                        .join(' · ')}
                    />
                  </ListItem>
                ))}
              </List>
            )}
          </Section>
        </Stack>
      )}
    </AdminLayout>
  );
}

function statusChip(t: (k: string) => string, r: Review) {
  if (r.verificationStatus === 'verified') return <Chip color="success" label={t('statusVerified')} />;
  if (r.verificationStatus === 'rejected') return <Chip color="error" label={t('statusRejected')} />;
  return <Chip color="info" label={r.submittedAt ? t('statusPending') : t('notSubmitted')} />;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card component="section" aria-label={title}>
      <CardContent>
        <Typography variant="h3" component="h2" sx={{ mb: 2 }}>
          {title}
        </Typography>
        {children}
      </CardContent>
    </Card>
  );
}

function Term({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <Typography component="dt" variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography component="dd" variant="body2" sx={{ m: 0 }}>
        {children}
      </Typography>
    </>
  );
}

/** One document: open it in the viewer, and its advisory findings. */
function DocumentRow({ doc, failed }: { doc: ReviewDocument; failed: boolean }) {
  const { t } = useTranslation();
  const { api, lang } = useApp();
  const [view, setView] = useState<{ url: string; type: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);

  useEffect(() => () => {
    if (view) URL.revokeObjectURL(view.url);
  }, [view]);

  const open = async () => {
    setOpening(true);
    setError(null);
    try {
      const blob = await api.getBlob(`/v1/admin/documents/${doc.id}`);
      setView({ url: URL.createObjectURL(blob), type: blob.type });
    } catch (e) {
      setError(e instanceof ApiError && e.message ? e.message : t('networkError'));
    } finally {
      setOpening(false);
    }
  };

  return (
    <Box data-testid={`doc-${doc.docType}`} sx={{ border: 1, borderColor: failed ? 'warning.main' : 'divider', borderRadius: 2, p: 2 }}>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <Box>
          <Typography variant="subtitle1" component="h3">
            {t(`doc_${doc.docType}`)}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {formatDate(doc.uploadedAt, lang)}
          </Typography>
        </Box>
        <Button variant="outlined" onClick={open} disabled={opening}>
          {t('openDocument')}
        </Button>
      </Stack>
      {error && (
        <Alert severity="error" sx={{ mt: 1 }}>
          {error}
        </Alert>
      )}
      <Findings findings={doc.aiFindings} />
      <Dialog open={view !== null} onClose={() => setView(null)} maxWidth="lg" fullWidth>
        <DialogTitle>{t(`doc_${doc.docType}`)}</DialogTitle>
        <DialogContent>
          {view &&
            (view.type === 'application/pdf' ? (
              <Box component="iframe" title={t(`doc_${doc.docType}`)} src={view.url} sandbox="" sx={{ width: '100%', height: '70vh', border: 0 }} />
            ) : (
              <Box component="img" alt={t(`doc_${doc.docType}`)} src={view.url} sx={{ maxWidth: '100%', display: 'block', mx: 'auto' }} />
            ))}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setView(null)}>{t('closeDocument')}</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

function Findings({ findings }: { findings: AiFindings | null }) {
  const { t } = useTranslation();
  const { lang } = useApp();
  if (!findings) return null;
  const color = findings.status === 'warning' ? 'warning' : findings.status === 'ok' ? 'success' : 'default';
  const warnings = (findings.checks ?? []).filter((c) => c.status === 'warning');
  return (
    <Box sx={{ mt: 1.5 }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <Typography variant="body2" color="text.secondary">
          {t('assistantTitle')}:
        </Typography>
        <Chip size="small" variant="outlined" color={color} label={t(`ai_${findings.status}`)} />
      </Stack>
      {warnings.length > 0 && (
        <Box component="ul" sx={{ m: 0, mt: 0.5, ps: 3 }}>
          {warnings.map((c) => (
            <Typography component="li" variant="body2" key={c.name}>
              {lang === 'ar' ? c.reason_ar : c.reason_en}
            </Typography>
          ))}
        </Box>
      )}
    </Box>
  );
}

/** Approve with the RC-04 checklist, or reject with a fixed reason. Nothing is pre-selected. */
function Decision({ review, onDone }: { review: Review; onDone: () => void }) {
  const { t } = useTranslation();
  const { api } = useApp();
  const hasProof = review.documents.some((d) => d.docType === 'EXPERIENCE_PROOF');
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [proof, setProof] = useState<'' | 'plausible' | 'not_provided'>('');
  const [reason, setReason] = useState('');
  const [failed, setFailed] = useState<DocType[]>([]);
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);
  const [confirm, setConfirm] = useState<'approve' | 'reject' | null>(null);

  const allChecked = CHECKS.every((c) => checks[c]) && proof !== '' && !(hasProof && proof === 'not_provided');
  const noteText = note.trim();
  const noteError = reason === 'other' && noteText.length < 5 ? t('noteRequired') : noteText.length > 0 && noteText.length < 5 ? t('noteTooShort') : null;
  const docsError = NEEDS_DOCS.has(reason) && failed.length === 0 ? t('failedDocsRequired') : null;
  const rejectValid = reason !== '' && !noteError && !docsError;

  const decide = useMutation({
    mutationFn: (kind: 'approve' | 'reject') =>
      kind === 'approve'
        ? api.post(`/v1/admin/verifications/${review.mechanicId}/approve`, {
            checklist: { ...Object.fromEntries(CHECKS.map((c) => [c, true])), experienceProof: proof },
          })
        : api.post(`/v1/admin/verifications/${review.mechanicId}/reject`, {
            reasonCode: reason,
            ...(noteText ? { note: noteText } : {}),
            ...(failed.length ? { failedDocTypes: failed } : {}),
          }),
    onSuccess: () => {
      setConfirm(null);
      onDone();
    },
    onError: () => setConfirm(null),
  });

  return (
    <Section title={t('decisionTitle')}>
      {decide.isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {decide.error.message || t('networkError')}
        </Alert>
      )}
      <Box sx={{ display: 'grid', gap: 4, gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' } }}>
        <FormControl component="fieldset">
          <FormLabel component="legend">{t('checklistTitle')}</FormLabel>
          <FormGroup>
            {CHECKS.map((c) => (
              <FormControlLabel
                key={c}
                control={<Checkbox checked={!!checks[c]} onChange={(e) => setChecks({ ...checks, [c]: e.target.checked })} />}
                label={t(`check_${c}`)}
              />
            ))}
          </FormGroup>
          <FormLabel id="proof-label" sx={{ mt: 2 }}>
            {t('experienceProof')}
          </FormLabel>
          <RadioGroup row aria-labelledby="proof-label" value={proof} onChange={(e) => setProof(e.target.value as typeof proof)}>
            <FormControlLabel value="plausible" control={<Radio />} label={t('proofPlausible')} disabled={!hasProof} />
            <FormControlLabel value="not_provided" control={<Radio />} label={t('proofNotProvided')} disabled={hasProof} />
          </RadioGroup>
          <Button variant="contained" color="primary" sx={{ mt: 2, alignSelf: 'flex-start' }} disabled={!allChecked || decide.isPending} onClick={() => setConfirm('approve')}>
            {t('approve')}
          </Button>
        </FormControl>

        <Box>
          <Typography variant="subtitle1" component="h3" sx={{ mb: 1 }}>
            {t('rejectTitle')}
          </Typography>
          <Stack spacing={2}>
            <FormControl fullWidth error={tried && reason === ''}>
              <InputLabel id="reason-label">{t('reasonLabel')}</InputLabel>
              <Select labelId="reason-label" label={t('reasonLabel')} value={reason} onChange={(e) => setReason(e.target.value)}>
                {review.rejectionCodes.map((c) => (
                  <MenuItem key={c} value={c}>
                    {t(`reason_${c}`)}
                  </MenuItem>
                ))}
              </Select>
              {tried && reason === '' && <FormHelperText>{t('required')}</FormHelperText>}
            </FormControl>
            <FormControl component="fieldset" error={tried && !!docsError}>
              <FormLabel component="legend">{t('failedDocsLabel')}</FormLabel>
              <FormGroup row>
                {review.documents.map((d) => (
                  <FormControlLabel
                    key={d.docType}
                    control={
                      <Checkbox
                        checked={failed.includes(d.docType)}
                        onChange={(e) => setFailed(e.target.checked ? [...failed, d.docType] : failed.filter((x) => x !== d.docType))}
                      />
                    }
                    label={t(`doc_${d.docType}`)}
                  />
                ))}
              </FormGroup>
              {tried && docsError && <FormHelperText>{docsError}</FormHelperText>}
            </FormControl>
            <TextField
              label={t('noteLabel')}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              multiline
              minRows={2}
              slotProps={{ htmlInput: { maxLength: 300 } }}
              error={tried && !!noteError}
              helperText={tried ? noteError : undefined}
            />
            {LOCKING.has(reason) && <Alert severity="warning">{t('lockWarning')}</Alert>}
            <Button
              variant="outlined"
              color="error"
              sx={{ alignSelf: 'flex-start' }}
              disabled={decide.isPending}
              onClick={() => {
                setTried(true);
                if (rejectValid) setConfirm('reject');
              }}
            >
              {t('reject')}
            </Button>
          </Stack>
        </Box>
      </Box>

      <Dialog open={confirm !== null} onClose={() => setConfirm(null)}>
        <DialogTitle>{confirm === 'approve' ? t('approveConfirmTitle') : t('rejectConfirmTitle')}</DialogTitle>
        <DialogContent>
          <DialogContentText>{confirm === 'approve' ? t('approveConfirmBody') : t('rejectConfirmBody')}</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(null)}>{t('cancel')}</Button>
          <Button variant="contained" color={confirm === 'reject' ? 'error' : 'primary'} disabled={decide.isPending} onClick={() => confirm && decide.mutate(confirm)}>
            {t('confirm')}
          </Button>
        </DialogActions>
      </Dialog>
      <Divider sx={{ mt: 3 }} />
    </Section>
  );
}

/** RC-04: lift the hold after a tampering or duplicate rejection, with a logged reason. */
function Unlock({ mechanicId, onDone }: { mechanicId: string; onDone: () => void }) {
  const { t } = useTranslation();
  const { api } = useApp();
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);
  const unlock = useMutation({
    mutationFn: () => api.post(`/v1/admin/verifications/${mechanicId}/unlock`, { reason: reason.trim() }),
    onSuccess: onDone,
  });
  const invalid = reason.trim().length < 5;
  return (
    <Section title={t('unlockTitle')}>
      <Typography variant="body2" sx={{ mb: 2 }}>
        {t('unlockBody')}
      </Typography>
      {unlock.isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {unlock.error.message || t('networkError')}
        </Alert>
      )}
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'flex-start' } }}>
        <TextField
          label={t('reasonLabel')}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          error={tried && invalid}
          helperText={tried && invalid ? t('noteRequired') : undefined}
          slotProps={{ htmlInput: { maxLength: 300 } }}
          sx={{ flex: 1 }}
        />
        <Button
          variant="contained"
          disabled={unlock.isPending}
          onClick={() => {
            setTried(true);
            if (!invalid) unlock.mutate();
          }}
        >
          {t('unlock')}
        </Button>
      </Stack>
    </Section>
  );
}
