import { supabase } from './supabaseClient';

const DEFAULT_BUCKET = 'menu-images';

export async function uploadImageToStorage(file, folder = 'products', bucket = DEFAULT_BUCKET) {
  if (!file) throw new Error('No file selected');

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const filePath = `${folder}/${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  return data.publicUrl;
}
