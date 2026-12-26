import { useState, type ReactNode } from 'react';
import { YarnFallbackIcon } from './Icons';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  fallbackSlot?: ReactNode;
}

export function SafeImage({
  src,
  alt,
  className = 'h-full w-full object-cover',
  fallbackTitle,
  fallbackSlot,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    if (fallbackSlot) return <>{fallbackSlot}</>;
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#fcf8fb] via-[#b99be0]/15 to-[#9fbaf0]/15 p-4 text-center text-[#3d2c4d]/60">
        <YarnFallbackIcon className="h-9 w-9 text-[#d1588f]/65" />
        {fallbackTitle && (
          <span className="max-w-[16ch] truncate text-xs font-medium">{fallbackTitle}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
