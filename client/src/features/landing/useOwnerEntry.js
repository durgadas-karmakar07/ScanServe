import { useAuth } from '../../hooks/useAuth.js';

// Where the landing page's main button goes. A saved owner login sends the owner to their café
// instead of the sign-up page. It counts while it is still being checked too, so the buttons do
// not change under the visitor while the free server wakes up; a login that turns out to be old
// simply lands on the log in page.
export function useOwnerEntry() {
  const { status } = useAuth();
  const isOwner = status !== 'anonymous';

  return isOwner
    ? { isOwner, to: '/owner/overview', label: 'Go to your café' }
    : { isOwner, to: '/owner/register', label: 'Create your café' };
}
