import { supabase } from './supabaseClient';

export async function fetchAllProducts() {
  const { data, error } = await supabase
    .from('products')
    .select(
      'id, category_id, name, description, image_url, price, stock_quantity, is_available, created_at, updated_at, categories(id, name)'
    )
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function createProduct(payload) {
  const { data, error } = await supabase
    .from('products')
    .insert({
      category_id: payload.category_id,
      name: payload.name.trim(),
      description: payload.description?.trim() || null,
      image_url: payload.image_url?.trim() || null,
      price: Number(payload.price),
      stock_quantity: Number(payload.stock_quantity),
      is_available: Boolean(payload.is_available),
    })
    .select('*, categories(id, name)')
    .single();

  if (error) throw error;
  return data;
}

export async function updateProduct(id, payload) {
  const { data, error } = await supabase
    .from('products')
    .update({
      category_id: payload.category_id,
      name: payload.name.trim(),
      description: payload.description?.trim() || null,
      image_url: payload.image_url?.trim() || null,
      price: Number(payload.price),
      stock_quantity: Number(payload.stock_quantity),
      is_available: Boolean(payload.is_available),
    })
    .eq('id', id)
    .select('*, categories(id, name)')
    .single();

  if (error) throw error;
  return data;
}

export async function toggleProductAvailability(id, isAvailable) {
  const { data, error } = await supabase
    .from('products')
    .update({ is_available: isAvailable })
    .eq('id', id)
    .select('*, categories(id, name)')
    .single();

  if (error) throw error;
  return data;
}

export async function deleteProduct(id) {
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw error;
}
