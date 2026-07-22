import { useMutation } from '@tanstack/react-query';
import { sendContactMessage } from '../api/contact';

export function useSendContactMutation() {
  return useMutation({ mutationFn: sendContactMessage });
}
