/**
 * Utility to compress uploaded images on the client side before saving.
 * Resizes to max 1024px and compresses to lightweight WebP/JPEG (~40KB - 90KB)
 * so pages load fast and storage remains compact.
 */

export function compressImage(
  file: File,
  maxWidth = 1024,
  maxHeight = 1024,
  quality = 0.72
): Promise<{ dataUrl: string; sizeKb: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Failed to load image'));
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          const fallbackDataUrl = e.target?.result as string;
          resolve({ dataUrl: fallbackDataUrl, sizeKb: Math.round(file.size / 1024) });
          return;
        }

        // Draw and compress
        ctx.drawImage(img, 0, 0, width, height);

        // Try WebP, fallback to JPEG
        let dataUrl = canvas.toDataURL('image/webp', quality);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }

        const estimatedSizeKb = Math.round((dataUrl.length * 3) / 4 / 1024);
        resolve({ dataUrl, sizeKb: estimatedSizeKb });
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Safe localStorage setter that never throws or emits console.error on QuotaExceededError.
 * Large datasets should use persistData() from persistentDb.ts instead.
 */
export function safeLocalStorageSet(key: string, value: string): boolean {
  try {
    if (value.length > 200_000) {
      return false;
    }
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
