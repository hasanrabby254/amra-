import { SUPABASE_MEDIA_BUCKET, supabase } from './supabase';

/**
 * Compresses an image file in the browser via Canvas so mobile uploads stay fast
 * while preserving sharp clarity.
 */
export async function compressImageFile(
  file: File,
  maxDimension = 1440,
  quality = 0.84
): Promise<Blob> {
  if (file.type === 'image/gif') {
    return file;
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            resolve(file);
          }
        },
        'image/jpeg',
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('ছবিটি পড়া যায়নি।'));
    };

    img.src = objectUrl;
  });
}

function mapSupabaseStorageErrorBn(error: unknown): string {
  const msg =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message).toLowerCase()
      : '';

  if (msg.includes('bucket not found')) {
    return 'Supabase Storage বাকেট এখনো তৈরি হয়নি। SQL Editor-এ schema.sql কোডটি Run করুন।';
  }
  if (msg.includes('row-level security') || msg.includes('unauthorized') || msg.includes('permission')) {
    return 'ফাইল আপলোডের অনুমতি নেই। Supabase Storage পলিসি পরীক্ষা করুন।';
  }
  if (msg.includes('payload too large') || msg.includes('size')) {
    return 'ফাইলটি অনেক বড়। একটু ছোট ফাইল পাঠানোর চেষ্টা করুন।';
  }
  return 'ফাইল আপলোড করা যায়নি। Supabase Storage চালু আছে কি না দেখুন।';
}

export async function uploadMediaBlob(
  storagePath: string,
  blob: Blob,
  contentType: string,
  onProgress?: (percent: number) => void
): Promise<string> {
  onProgress?.(25);

  const { error } = await supabase.storage
    .from(SUPABASE_MEDIA_BUCKET)
    .upload(storagePath, blob, {
      contentType,
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    throw new Error(mapSupabaseStorageErrorBn(error));
  }

  onProgress?.(90);

  const { data } = supabase.storage
    .from(SUPABASE_MEDIA_BUCKET)
    .getPublicUrl(storagePath);

  onProgress?.(100);
  return data.publicUrl;
}
