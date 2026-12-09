/* eslint-disable @next/next/no-img-element */
import React from 'react';
import { Download } from 'lucide-react';
import { detectMediaKind } from '@/lib/media';

/**
 * Renders a file as what it really is. Type comes from the MIME type or the
 * file itself, never from the name of the field that held it.
 */
export function MediaPreview({
  src,
  mimeType,
  alt,
  className = '',
}: {
  src?: string | null;
  mimeType?: string | null;
  alt: string;
  className?: string;
}) {
  if (!src) {
    return <div className="text-sm text-gray-400">Not available</div>;
  }
  const kind = detectMediaKind(src, mimeType);

  if (kind === 'image') {
    return <img src={src} alt={alt} className={`max-h-96 rounded-lg object-contain ${className}`} />;
  }
  if (kind === 'video') {
    return <video src={src} controls preload="metadata" aria-label={alt} className={`max-h-96 rounded-lg ${className}`} />;
  }
  return (
    <a
      href={src}
      target="_blank"
      rel="noopener noreferrer"
      download
      className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
    >
      <Download size={14} /> Download {alt}
    </a>
  );
}
