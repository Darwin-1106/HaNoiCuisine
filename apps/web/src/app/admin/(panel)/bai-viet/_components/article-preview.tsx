// Live Markdown preview of an article body: no raw HTML, no images, only safe links that open in a new tab
import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import '../bai-viet.css';

export function safePreviewHref(href: string | null | undefined): string | null {
    const value = href?.trim();
    if (!value) {
        return null;
    }
    if (value.startsWith('/')) {
        return value.startsWith('//') || value.includes('\\') ? null : value;
    }
    try {
        const url = new URL(value);
        return url.protocol === 'https:' || url.protocol === 'http:' || url.protocol === 'mailto:' ? url.href : null;
    } catch {
        return null;
    }
}

function withoutNode<P extends { node?: unknown }>(props: P): Omit<P, 'node'> {
    const rest = { ...props };
    delete rest.node;
    return rest;
}

const components: Components = {
    h1: (props) => <h2 {...withoutNode(props)} />,
    img: () => null,
    table: (props) => (
        <div className="admin-prose__table">
            <table {...withoutNode(props)} />
        </div>
    ),
    a: ({ href, children, ...rest }) => {
        const safe = safePreviewHref(href);
        if (!safe) {
            return <span>{children}</span>;
        }
        return (
            <a {...withoutNode(rest)} href={safe} target="_blank" rel="noopener noreferrer">
                {children}
                <span className="sr-only"> (mở trong tab mới)</span>
            </a>
        );
    },
};

export function ArticlePreview({ content }: { content: string }) {
    if (!content.trim()) {
        return <p className="text-sm/[22px] text-ink-muted">Nội dung xem trước sẽ hiện ở đây.</p>;
    }
    return (
        <div className="admin-prose">
            <Markdown remarkPlugins={[remarkGfm]} skipHtml components={components}>
                {content}
            </Markdown>
        </div>
    );
}
