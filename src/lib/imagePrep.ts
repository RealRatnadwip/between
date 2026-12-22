const MAX_DIMENSION = 1400;
const JPEG_QUALITY = 0.82;
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

export interface PreparedImage {
  dataBase64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif';
  sizeBytes: number;
  previewUrl: string;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export async function prepareImageForUpload(file: File): Promise<PreparedImage> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPEG, PNG, WebP, or GIF).');
  }

  // Preserve small GIFs directly so animation isn't lost.
  if (file.type === 'image/gif' && file.size <= MAX_UPLOAD_BYTES) {
    const buf = await file.arrayBuffer();
    return {
      dataBase64: arrayBufferToBase64(buf),
      mimeType: 'image/gif',
      sizeBytes: buf.byteLength,
      previewUrl: URL.createObjectURL(file),
    };
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read that image file.'));
      el.src = bitmapUrl;
    });

    let { width, height } = img;
    if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
      const scale = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
      width = Math.max(1, Math.round(width * scale));
      height = Math.max(1, Math.round(height * scale));
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Browser canvas is unavailable.');
    ctx.drawImage(img, 0, 0, width, height);

    let quality = JPEG_QUALITY;
    let blob: Blob | null = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', quality)
      );
      if (blob && blob.size <= MAX_UPLOAD_BYTES) break;
      quality -= 0.14;
    }

    if (!blob || blob.size > MAX_UPLOAD_BYTES) {
      throw new Error('Image is still larger than 2 MB after resizing. Try a smaller photo.');
    }

    const buf = await blob.arrayBuffer();
    return {
      dataBase64: arrayBufferToBase64(buf),
      mimeType: 'image/jpeg',
      sizeBytes: buf.byteLength,
      previewUrl: URL.createObjectURL(blob),
    };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}
