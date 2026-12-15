/** Shapes of the admin API used by A-02 – A-05 (backend `modules/admin/routes.ts`). */
export type DocType = 'ID_FRONT' | 'ID_BACK' | 'DRIVING_LICENCE' | 'SELFIE' | 'EXPERIENCE_PROOF';
export const DOC_TYPES: DocType[] = ['ID_FRONT', 'ID_BACK', 'DRIVING_LICENCE', 'SELFIE', 'EXPERIENCE_PROOF'];

export interface Dashboard {
  pendingVerifications: number;
  newReports: number;
  lockedResubmissions?: number;
}

export interface QueueItem {
  mechanicId: string;
  name: string;
  submittedAt: string;
  resubmission: boolean;
  assistantWarnings: number;
}

export interface AiCheck {
  name: string;
  status: string;
  reason_en: string;
  reason_ar: string;
}

export interface AiFindings {
  status: 'ok' | 'warning' | 'unavailable' | 'not_applicable';
  checks?: AiCheck[];
  advisory: true;
}

export interface ReviewDocument {
  id: string;
  docType: DocType;
  uploadedAt: string;
  sha256: string;
  aiFindings: AiFindings | null;
}

export interface HistoryEntry {
  decision: 'verified' | 'rejected';
  rejectionCode: string | null;
  note: string | null;
  failedDocTypes: DocType[];
  locked: boolean;
  submittedAt: string | null;
  decidedAt: string;
  admin: string | null;
}

export interface Review {
  mechanicId: string;
  profile: { firstName: string; lastName: string; phone: string | null; registeredAt: string; carMakes: string[] };
  verificationStatus: 'pending' | 'verified' | 'rejected';
  submittedAt: string | null;
  resubmissionCount: number;
  documents: ReviewDocument[];
  missing: DocType[];
  identityOption: 'id_card' | 'licence' | null;
  rc04Checklist: string[];
  rejectionCodes: string[];
  maxResubmissions: number;
  rejectionCode: string | null;
  rejectionReason: string | null;
  failedDocTypes: DocType[];
  resubmissionLocked: boolean;
  history: HistoryEntry[];
}

export interface AdminUser {
  id: string;
  role: 'customer' | 'mechanic' | 'vendor' | 'admin';
  firstName: string;
  lastName: string;
  phone: string | null;
  accountStatus: 'active' | 'suspended' | 'deleted';
  createdAt: string;
  lastLoginAt: string | null;
  verificationStatus: 'pending' | 'verified' | 'rejected' | null;
  resubmissionLocked: boolean | null;
}

export interface UserPage {
  page: number;
  pageSize: number;
  total: number;
  users: AdminUser[];
}
