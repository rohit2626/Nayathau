import { supabaseAdmin } from "@/lib/supabase";

export async function uploadImageObject(
  storagePath: string,
  buffer: Buffer,
  contentType: string
) {
  const { error } = await supabaseAdmin.storage
    .from("listing-images")
    .upload(storagePath, buffer, {
      contentType,
      upsert: false,
    });

  if (error) {
    throw error;
  }
}

export function getPublicImageUrl(storagePath: string) {
  const { data } = supabaseAdmin.storage
    .from("listing-images")
    .getPublicUrl(storagePath);

  return data.publicUrl;
}

export async function deleteImageObject(storagePath: string) {
  const { error } = await supabaseAdmin.storage
    .from("listing-images")
    .remove([storagePath]);

  if (error) {
    throw error;
  }
}
