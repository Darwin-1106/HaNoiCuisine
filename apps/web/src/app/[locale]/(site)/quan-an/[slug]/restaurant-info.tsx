// Restaurant info card: address, opening hours, price range, phone and a Google Maps directions link
import { Clock, MapPin, Phone, Wallet, type LucideIcon } from 'lucide-react';
import { useLocale, useTranslations, type Locale } from 'next-intl';
import type { ReactNode } from 'react';
import { buttonClasses } from '@/components/ui/button';
import { contentLang } from '@/i18n/content';
import type { RestaurantDetail } from '@/lib/api/types';
import { formatPriceRange } from '@/lib/format';

function InfoRow({
    icon: Icon,
    label,
    lang,
    children,
}: {
    icon: LucideIcon;
    label: string;
    lang?: Locale;
    children: ReactNode;
}) {
    return (
        <div className="flex gap-3">
            <Icon aria-hidden="true" size={20} className="mt-0.5 shrink-0 text-ink-brand" />
            <div className="flex min-w-0 flex-col gap-0.5">
                <dt className="text-xs font-medium tracking-[0.2px] text-ink-muted">{label}</dt>
                <dd lang={lang} className="text-sm font-medium break-words text-ink">
                    {children}
                </dd>
            </div>
        </div>
    );
}

export function directionsUrl(restaurant: Pick<RestaurantDetail, 'name' | 'address' | 'district'>): string {
    const place = [restaurant.name, restaurant.address, restaurant.district.name, 'Hà Nội'].join(', ');
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(place)}`;
}

export function RestaurantInfo({ restaurant }: { restaurant: RestaurantDetail }) {
    const t = useTranslations('restaurantDetail.info');
    const locale = useLocale();
    const price = formatPriceRange(restaurant.priceMin, restaurant.priceMax, locale);
    const phoneHref = restaurant.phone ? restaurant.phone.replace(/[^\d+]/g, '') : '';
    const directions = directionsUrl(restaurant);
    const lang = contentLang(locale);

    return (
        <div className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-4 shadow-raised md:rounded-3xl md:p-6">
            <dl className="flex flex-col gap-3.5 md:gap-5">
                <InfoRow icon={MapPin} label={t('address')} lang={lang}>
                    {restaurant.address}, {restaurant.district.name}
                </InfoRow>
                {restaurant.openHours ? (
                    <InfoRow icon={Clock} label={t('openHours')} lang={lang}>
                        {restaurant.openHours}
                    </InfoRow>
                ) : null}
                {price ? (
                    <InfoRow icon={Wallet} label={t('price')}>
                        {t('pricePerPerson', { price })}
                    </InfoRow>
                ) : null}
                {restaurant.phone ? (
                    <InfoRow icon={Phone} label={t('phone')}>
                        {phoneHref ? (
                            <a
                                href={`tel:${phoneHref}`}
                                className="rounded-sm underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                            >
                                {restaurant.phone}
                            </a>
                        ) : (
                            restaurant.phone
                        )}
                    </InfoRow>
                ) : null}
            </dl>
            <a
                href={directions}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses('primary', 'md', 'w-full')}
            >
                {t('directions')}
                <span className="sr-only">{t('directionsNote')}</span>
            </a>
        </div>
    );
}
