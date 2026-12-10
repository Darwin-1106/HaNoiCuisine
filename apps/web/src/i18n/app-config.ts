// next-intl type registration: locales from the routing config and message keys from the Vietnamese catalogue
import type { Messages } from './messages';
import type { AppLocale } from './routing';

declare module 'next-intl' {
    interface AppConfig {
        Locale: AppLocale;
        Messages: Messages;
    }
}
