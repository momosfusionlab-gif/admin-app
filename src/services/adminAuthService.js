import { supabase } from './supabaseClient';

export async function checkAdminUser(userId) {
  if (!userId) return null;
  const { data, error } = await supabase
    .from('admin_users')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function signInAdmin({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) throw error;

  const user = data?.user;
  if (!user) {
    throw new Error('Authentication failed.');
  }

  const adminRecord = await checkAdminUser(user.id);
  if (!adminRecord) {
    await supabase.auth.signOut();
    throw new Error('Access denied. This account is not authorized as an administrator.');
  }

  return { session: data.session, user, adminRecord };
}

export async function signOutAdmin() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
