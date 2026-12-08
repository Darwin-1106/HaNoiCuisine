// Tiled Hà Nội landmark pattern placed behind a positioned parent, scrolling with the page
export function PatternBackground({ opacity = 'opacity-50' }: { opacity?: 'opacity-50' | 'opacity-35' }) {
    return (
        <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 -z-10 bg-[url(/images/hoa-tiet-di-tich.webp)] bg-size-[752px] bg-repeat mix-blend-darken ${opacity}`}
        />
    );
}
