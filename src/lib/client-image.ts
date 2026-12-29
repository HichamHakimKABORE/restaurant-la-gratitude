'use client';

const DEFAULT_MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 Mo avant compression côté navigateur

export class UploadImageError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = 'UploadImageError';
    this.status = status;
  }
}

/**
 * Redimensionne et compresse une image en Blob WebP (ou JPEG si WebP n'est pas supporté),
 * prêt à être envoyé vers /api/upload (Vercel Blob).
 */
export function compressImageFileToBlob(
  file: File,
  maxDim = 960,
  quality = 0.82,
  maxFileBytes = DEFAULT_MAX_FILE_BYTES
): Promise<Blob> {
  if (!file.type || !file.type.startsWith('image/')) {
    return Promise.reject(new Error('Format non supporté. Sélectionnez une image (JPG, PNG, WEBP).'));
  }
  if (file.size <= 0 || file.size > maxFileBytes) {
    return Promise.reject(new Error('Fichier trop lourd (maximum 15 Mo avant compression).'));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width;
        let h = img.height;
        if (w > h && w > maxDim) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else if (h > maxDim) {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Erreur de traitement canvas.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob(
          blob => {
            if (!blob) {
              reject(new Error('Impossible de compresser cette image.'));
              return;
            }
            if (blob.type === 'image/webp' || blob.type === 'image/jpeg' || blob.type === 'image/png') {
              resolve(blob);
              return;
            }
            canvas.toBlob(
              fallbackBlob => {
                if (fallbackBlob) resolve(fallbackBlob);
                else reject(new Error('Impossible de compresser cette image.'));
              },
              'image/jpeg',
              quality
            );
          },
          'image/webp',
          quality
        );
      };
      img.onerror = () => reject(new Error('Impossible de lire cette image.'));
      img.src = ev.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Impossible de charger ce fichier.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Compresse une image côté navigateur puis l'envoie vers /api/upload (Vercel Blob)
 * et retourne l'URL publique.
 */
export async function uploadImageToBlob(
  file: File,
  options: { folder: 'dishes' | 'gallery'; slug?: string; maxDim?: number }
): Promise<string> {
  const blob = await compressImageFileToBlob(file, options.maxDim ?? 960, 0.82);
  if (blob.size > 2 * 1024 * 1024) {
    throw new UploadImageError('Image trop lourde après compression (max 2 Mo).', 400);
  }
  const ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg';
  const formData = new FormData();
  formData.append('file', new File([blob], `upload.${ext}`, { type: blob.type }));
  formData.append('folder', options.folder);
  if (options.slug) {
    formData.append('slug', options.slug);
  }

  const res = await fetch('/api/upload', {
    method: 'POST',
    body: formData
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || typeof data.url !== 'string' || !data.url) {
    throw new UploadImageError(data.error || 'Impossible d’envoyer l’image.', res.status);
  }
  return data.url;
}
export function compressImageFileToBase64(
  file: File,
  maxDim = 760,
  maxFileBytes = DEFAULT_MAX_FILE_BYTES
): Promise<string> {
  if (!file.type || !file.type.startsWith('image/')) {
    return Promise.reject(new Error('Format non supporté. Sélectionnez une image (JPG, PNG, WEBP).'));
  }
  if (file.size <= 0 || file.size > maxFileBytes) {
    return Promise.reject(new Error('Fichier trop lourd (maximum 15 Mo avant compression).'));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width;
        let h = img.height;
        if (w > h && w > maxDim) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else if (h > maxDim) {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        } else {
          reject(new Error('Erreur de traitement canvas.'));
        }
      };
      img.onerror = () => reject(new Error('Impossible de lire cette image.'));
      img.src = ev.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Impossible de charger ce fichier.'));
    reader.readAsDataURL(file);
  });
}
