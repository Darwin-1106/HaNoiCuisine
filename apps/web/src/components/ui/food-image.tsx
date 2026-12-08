// Food or cover image that falls back to a quiet monogram placeholder when the API has no image
import Image from 'next/image';

type FoodImageProps = {
    src: string | null;
    alt: string;
    className?: string;
    sizes?: string;
    priority?: boolean;
};

export function FoodImage({
    src,
    alt,
    className = '',
    sizes = '(min-width: 768px) 33vw, 100vw',
    priority,
}: FoodImageProps) {
    if (src && src.startsWith('https://')) {
        return (
            <div className={`relative overflow-hidden bg-muted ${className}`.trim()}>
                <Image
                    src={src}
                    alt={alt}
                    fill
                    sizes={sizes}
                    className="object-cover"
                    unoptimized
                    priority={priority}
                />
            </div>
        );
    }
    const initial = alt.trim().charAt(0).toLocaleUpperCase('vi-VN') || '·';
    return (
        <div
            role="img"
            aria-label={alt}
            className={`flex items-center justify-center overflow-hidden bg-muted ${className}`.trim()}
        >
            <span aria-hidden="true" className="font-serif text-heading-s text-line-strong">
                {initial}
            </span>
        </div>
    );
}
