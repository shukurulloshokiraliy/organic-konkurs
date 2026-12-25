export const isConfigured = true;
const session = { user: { id: 'demo' } };
export const supabase = { auth: {
  getSession: async () => ({ data: { session } }),
  onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
  signOut: async () => ({}), signInWithPassword: async () => ({ error: null }),
} };
