import { useState } from 'react';
import type { LucideIcon } from 'lucide-react';

interface CoverImageProps {
    src?: string | null;
    /** Shown in the placeholder when there is no image or it fails to load. */
    icon: LucideIcon;
    iconSize?: number;
    /** Size and shape, shared by the image and the placeholder so nothing shifts if the image fails. */
    className: string;
    /** Extra classes for the image only (e.g. hover zoom). */
    imageClassName?: string;
    /** Lazy-load below-the-fold images (list cards); leave off for the detail page's main image. */
    isLazy?: boolean;
}

/** A post's own image, or a plain icon placeholder. Never a stock photo. */
export function CoverImage({ src, icon: Icon, iconSize = 40, className, imageClassName = '', isLazy = false }: CoverImageProps) {
    // Keyed by URL, so a new image gets a fresh try after an earlier one failed.
    const [failedSrc, setFailedSrc] = useState<string | null>(null);

    if (!src || failedSrc === src) {
        return (
            <span className={`grid place-items-center bg-soft-linen/70 text-midnight-teal/25 ${className}`}>
                <Icon size={iconSize} aria-hidden="true" />
            </span>
        );
    }

    return (
        <img
            src={src}
            alt=""
            loading={isLazy ? 'lazy' : undefined}
            decoding={isLazy ? 'async' : undefined}
            onError={() => setFailedSrc(src)}
            className={`object-cover ${className} ${imageClassName}`}
        />
    );
}
