/**
 * Decide whether a file is an image or a video from its real type,
 * never from the name of the field that holds it.
 */

export type MediaKind = 'image' | 'video' | 'unknown';

const IMAGE_EXT = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'avif', 'bmp', 'svg']);
const VIDEO_EXT = new Set(['mp4', 'webm', 'mov', 'm4v', 'ogv', 'mkv']);

function kindFromMime(mime?: string | null): MediaKind {
  const m = (mime || '').trim().toLowerCase();
  if (m.startsWith('image/')) return 'image';
  if (m.startsWith('video/')) return 'video';
  return 'unknown';
}

export function detectMediaKind(src?: string | null, mimeType?: string | null): MediaKind {
  const fromMime = kindFromMime(mimeType);
  if (fromMime !== 'unknown') return fromMime;
  if (!src) return 'unknown';

  const dataUri = /^data:([^;,]+)/i.exec(src);
  if (dataUri) return kindFromMime(dataUri[1]);

  const path = src.split('#')[0].split('?')[0];
  const dot = path.lastIndexOf('.');
  if (dot === -1 || path.slice(dot).includes('/')) return 'unknown';
  const ext = path.slice(dot + 1).toLowerCase();
  if (IMAGE_EXT.has(ext)) return 'image';
  if (VIDEO_EXT.has(ext)) return 'video';
  return 'unknown';
}
