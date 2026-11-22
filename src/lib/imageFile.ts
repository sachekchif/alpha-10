export interface FileToDataUriOptions {
  /** Maximum file size in bytes (default 1 MB) */
  maxBytes?: number;
  /** Allowed MIME types */
  acceptMimeTypes?: string[];
}

const DEFAULT_ACCEPT = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/svg+xml',
  'image/webp',
];

/**
 * Validates and converts an uploaded image File into a base64 data URI
 * (e.g. `data:image/png;base64,...`) suitable for Stock Catalog endpoints.
 */
export function fileToDataUri(
  file: File,
  options: FileToDataUriOptions = {}
): Promise<{ dataUri: string; mimeType: string }> {
  const maxBytes = options.maxBytes ?? 1_048_576; // 1 MB
  const accept = options.acceptMimeTypes ?? DEFAULT_ACCEPT;

  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('Please choose an image file.'));
      return;
    }

    if (file.type && !accept.includes(file.type.toLowerCase())) {
      reject(new Error('Unsupported file format. Please upload a PNG, JPG, SVG, or WebP image.'));
      return;
    }

    if (file.size > maxBytes) {
      const mb = (maxBytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, '');
      reject(new Error(`Image must be ${mb} MB or smaller.`));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Could not read the selected image file.'));
        return;
      }
      resolve({
        dataUri: result,
        mimeType: file.type || 'image/png',
      });
    };
    reader.onerror = () => {
      reject(new Error('Failed to read the selected image file.'));
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Ensures a stored base64 string or data URI is renderable as an <img src="..." />.
 */
export function toRenderableImageSrc(value?: string | null, fallbackMime = 'image/png'): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }
  return `data:${fallbackMime};base64,${trimmed}`;
}
