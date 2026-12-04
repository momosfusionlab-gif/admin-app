import { supabase } from './supabaseClient';

export async function fetchAllCategories() {
  const { data, error } = await supabase
    .from('categories')
    .select('id, name, description, image_url, is_active, sort_order, created_at')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function createCategory(payload) {
  const { data, error } = await supabase
    .from('categories')
    .insert({
      name: payload.name.trim(),
      description: payload.description?.trim() || null,
      image_url: payload.image_url?.trim() || null,
      is_active: Boolean(payload.is_active),
      sort_order: Number(payload.sort_order ?? 0),
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateCategory(id, payload) {
  const { data, error } = await supabase
    .from('categories')
    .update({
      name: payload.name.trim(),
      description: payload.description?.trim() || null,
      image_url: payload.image_url?.trim() || null,
      is_active: Boolean(payload.is_active),
      sort_order: Number(payload.sort_order ?? 0),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function toggleCategoryActive(id, isActive) {
  const { data, error } = await supabase
    .from('categories')
    .update({ is_active: isActive })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteCategory(id) {
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw error;
}
