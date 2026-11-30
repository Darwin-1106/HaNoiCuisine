// Site footer: slim bar with the site name, a short tagline and the copyright line
export function SiteFooter() {
    return (
        <footer className="border-t border-line">
            <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-6 text-sm text-ink-muted md:flex-row md:items-center md:justify-between">
                <p className="font-serif text-title text-ink">HaNoiCuisine</p>
                <p>Ẩm thực Hà Nội, từ quán vỉa hè đến bếp nhà.</p>
                <p>© 2026 HaNoiCuisine</p>
            </div>
        </footer>
    );
}
