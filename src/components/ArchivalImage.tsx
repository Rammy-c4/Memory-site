import { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { isImageCached, markImageLoaded } from '../utils/imagePreload';

interface ArchivalImageProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  fallbackTitle?: string;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
  skeletonTone?: 'dark' | 'light';
}

export function ArchivalImage({
  src,
  alt,
  className = '',
  imgClassName = '',
  fallbackTitle,
  loading = 'lazy',
  fetchPriority,
  skeletonTone = 'dark',
}: ArchivalImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(() => isImageCached(src));

  useEffect(() => {
    setHasError(false);
    if (isImageCached(src)) {
      setIsLoaded(true);
      return;
    }
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      markImageLoaded(src);
      setIsLoaded(true);
    } else {
      setIsLoaded(false);
    }
  }, [src]);

  if (hasError || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#241610] text-[#DFD1C0] px-6 py-8 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Camera className="w-6 h-6 mb-3 opacity-50" aria-hidden="true" />
        <p className="font-serif text-lg tracking-wide text-[#FAF6EE]">
          {fallbackTitle || alt}
        </p>
        <p className="mt-1 text-xs text-[#A38A7A]">Archival plate unavailable</p>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden ${
        skeletonTone === 'light' ? 'bg-[#EFE6DA]' : 'bg-[#241610]'
      } ${className}`}
    >
      {!isLoaded && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 pointer-events-none ${
            skeletonTone === 'light' ? 'archival-shimmer-light' : 'archival-shimmer-dark'
          }`}
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={loading}
        decoding="async"
        fetchPriority={fetchPriority}
        referrerPolicy="no-referrer"
        onLoad={() => {
          markImageLoaded(src);
          setIsLoaded(true);
        }}
        onError={() => setHasError(true)}
        className={`w-full h-full object-cover transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        } ${imgClassName}`}
      />
    </div>
  );
}
