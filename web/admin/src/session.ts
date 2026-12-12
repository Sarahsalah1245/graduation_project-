import { ApiError } from '@fenak/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useApp } from './context';

export interface AdminMe {
  id: string;
  firstName: string;
  lastName: string;
  adminLevel: 'verifier' | 'super_admin';
  recoveryCodesLeft: number;
}

/**
 * The signed-in admin, from `GET /v1/admin/me`. `null` = not signed in (no or expired cookies).
 * The cookies themselves are HttpOnly: the page never sees the tokens.
 */
export function useMe() {
  const { api } = useApp();
  return useQuery<AdminMe | null>({
    queryKey: ['me'],
    queryFn: async () => {
      try {
        return await api.get<AdminMe>('/v1/admin/me');
      } catch (e) {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) return null;
        throw e;
      }
    },
  });
}

export function useLogout() {
  const { api } = useApp();
  const qc = useQueryClient();
  return async () => {
    try {
      await api.post('/v1/admin/auth/logout', undefined, { renew: false });
    } catch {
      // Signed out locally in any case; the server session ends at its idle limit.
    }
    qc.setQueryData(['me'], null);
  };
}
