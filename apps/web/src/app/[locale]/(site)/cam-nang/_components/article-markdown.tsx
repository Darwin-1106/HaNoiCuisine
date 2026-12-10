// Renders an article's Markdown body without raw HTML, with safe links in the page locale and images left out
import { useLocale, useTranslations, type Locale } from 'next-intl';
import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { contentLang } from '@/i18n/content';
import { localizeSiteLink, toSafeLink } from '../_lib/article-format';

function withoutNode<P extends { node?: unknown }>(props: P): Omit<P, 'node'> {
    const rest = { ...props };
    delete rest.node;
    return rest;
}

function markdownComponents(newTab: string, locale: Locale): Components {
    return {
        h1: (props) => <h2 {...withoutNode(props)} />,
        img: () => null,
        table: (props) => (
            <div className="article-prose__table">
                <table {...withoutNode(props)} />
            </div>
        ),
        a: ({ href, children, ...rest }) => {
            const props = withoutNode(rest);
            const link = toSafeLink(href);
            if (!link) {
                return <span>{children}</span>;
            }
            if (link.external) {
                return (
                    <a {...props} href={link.href} target="_blank" rel="noopener noreferrer">
                        {children}
                        <span className="sr-only">{newTab}</span>
                    </a>
                );
            }
            return (
                <a {...props} href={localizeSiteLink(link, locale)}>
                    {children}
                </a>
            );
        },
    };
}

export function ArticleMarkdown({ content }: { content: string }) {
    const t = useTranslations('articles.markdown');
    const locale = useLocale();

    return (
        <div lang={contentLang(locale)} className="article-prose">
            <Markdown
                remarkPlugins={[remarkGfm]}
                remarkRehypeOptions={{
                    footnoteLabel: t('footnotes'),
                    footnoteBackLabel: t('footnoteBack'),
                    footnoteLabelProperties: { className: ['sr-only'], lang: locale },
                }}
                skipHtml
                components={markdownComponents(t('newTab'), locale)}
            >
                {content}
            </Markdown>
        </div>
    );
}
