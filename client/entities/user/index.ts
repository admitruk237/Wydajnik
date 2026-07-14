// Public API of the `user` entity.
//
// `useAuthStore` is a Zustand store (replaces the former React Context
// `useAuth()`). Consumers select the fields they need directly, e.g.:
//   const user = useAuthStore((s) => s.user);
//   const { user, signOut } = useAuthStore(useShallow((s) => ({ user: s.user, signOut: s.signOut })));
export { useAuthStore } from './model/useAuthStore';
export type { CurrentUser, TokenPair, AuthProvider } from './model/types';
export { getMe, deleteMe } from './api/users';
