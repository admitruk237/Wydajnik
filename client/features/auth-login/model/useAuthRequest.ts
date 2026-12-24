import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useRouter } from '@/shared/i18n/navigation';
import { isNetworkError } from './authRequestError';
import { getPostAuthRedirect } from './getPostAuthRedirect';
import { useFetchCurrentUser } from './useFetchCurrentUser';

type AuthErrorKey = 'loginError' | 'registerError';

export function useAuthRequest(
  errorKey: AuthErrorKey
): (request: () => Promise<unknown>) => Promise<void> {
  const t = useTranslations('landing');
  const router = useRouter();
  const fetchCurrentUser = useFetchCurrentUser();

  return async (request) => {
    try {
      await request();
      router.replace(getPostAuthRedirect(await fetchCurrentUser()));
    } catch (error) {
      toast.error(t(isNetworkError(error) ? 'networkError' : errorKey));
    }
  };
}
