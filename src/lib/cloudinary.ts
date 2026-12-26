import { cloudinaryConfig, isCloudinaryConfigured } from '../config.js';

const MAX_DIMENSION = 1600;
const JPEG_QUALITY = 0.85;

/**
 * Resizes an image file client-side to fit within 1600px on its longest edge
 * and encodes it as a JPEG Blob before uploading to Cloudinary.
 */
async function resizeImageToJpeg(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        let { naturalWidth: width, naturalHeight: height } = img;
        if (width <= 0 || height <= 0) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Could not read image dimensions.'));
          return;
        }

        if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
          if (width >= height) {
            height = Math.round((height * MAX_DIMENSION) / width);
            width = MAX_DIMENSION;
          } else {
            width = Math.round((width * MAX_DIMENSION) / height);
            height = MAX_DIMENSION;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Canvas is unavailable in this browser.'));
          return;
        }

        // Fill with soft white so transparent PNGs convert cleanly to JPEG
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) {
              reject(new Error('Failed to encode JPEG image.'));
              return;
            }
            resolve(blob);
          },
          'image/jpeg',
          JPEG_QUALITY
        );
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err instanceof Error ? err : new Error('Image resize failed.'));
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Could not load "${file.name}". Please choose a valid image.`));
    };

    img.src = objectUrl;
  });
}

/**
 * Resizes a local image file to max 1600px JPEG and uploads it directly to
 * Cloudinary using the unsigned upload preset configured in env vars.
 */
export async function uploadImageToCloudinary(file: File): Promise<string> {
  if (!isCloudinaryConfigured) {
    throw new Error(
      'Cloudinary is not configured. Please add VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET.'
    );
  }

  if (!file.type.startsWith('image/')) {
    throw new Error(`"${file.name}" is not a supported image file.`);
  }

  const resizedBlob = await resizeImageToJpeg(file);
  const safeBaseName = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_') || 'photo';

  const formData = new FormData();
  formData.append('file', resizedBlob, `${safeBaseName}.jpg`);
  formData.append('upload_preset', cloudinaryConfig.uploadPreset);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    cloudinaryConfig.cloudName
  )}/image/upload`;

  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    let message = 'Image upload failed.';
    try {
      const data = (await response.json()) as { error?: { message?: string } };
      if (data?.error?.message) {
        message = data.error.message;
      }
    } catch {
      // Fallback to generic message
    }
    throw new Error(message);
  }

  const result = (await response.json()) as { secure_url?: string };
  if (!result.secure_url || typeof result.secure_url !== 'string') {
    throw new Error('Cloudinary did not return a secure image URL.');
  }

  return result.secure_url;
}

/**
 * Inserts Cloudinary transformation parameters (default: f_auto,q_auto,w_800)
 * right after `/upload/` on Cloudinary image URLs. Returns other URLs unchanged.
 */
export function getOptimizedCloudinaryUrl(url: string, width = 800): string {
  if (!url || typeof url !== 'string') return '';
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) {
    return url;
  }
  const transform = `f_auto,q_auto,w_${width}`;
  if (url.includes(`/upload/${transform}/`) || url.includes('/upload/f_auto,')) {
    return url;
  }
  return url.replace('/upload/', `/upload/${transform}/`);
}
