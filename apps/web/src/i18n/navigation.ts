// Locale-aware navigation: Link, redirect, usePathname, useRouter and getPathname bound to the routing config
import { createNavigation } from 'next-intl/navigation';
import { routing } from './routing';

export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
