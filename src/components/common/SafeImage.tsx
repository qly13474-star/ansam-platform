import React, { memo, useEffect, useState } from 'react';
import { DynamicCoverCategory, DynamicThemedCover } from './PlatformThemeUI';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  badgeText?: string;
  category?: DynamicCoverCategory;
}

/**
 * Unified Resilient Image Component
 * Automatically generates a Petrol-Green (#0d1f22/#132a2e) & Gold (#d4a373)
 * cover whenever `src` is empty, set to 'auto', or fails to load.
 * Uses native lazy loading and async decoding for smooth mobile scrolling.
 */
export const SafeImage: React.FC<SafeImageProps> = memo(
  ({ src, alt, className = '', fallbackTitle, badgeText, category = 'default' }) => {
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
      setHasError(false);
    }, [src]);

    const cleanSrc = src?.trim() ?? '';
    const shouldUseGeneratedCover =
      hasError || !cleanSrc || cleanSrc.toLowerCase() === 'auto';

    if (shouldUseGeneratedCover) {
      return (
        <DynamicThemedCover
          title={fallbackTitle || alt}
          badgeText={badgeText}
          category={category}
          className={className}
        />
      );
    }

    return (
      <img
        src={cleanSrc}
        alt={alt}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className={className}
      />
    );
  }
);

SafeImage.displayName = 'SafeImage';
