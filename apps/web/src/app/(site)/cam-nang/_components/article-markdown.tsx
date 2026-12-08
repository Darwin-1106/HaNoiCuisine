// Renders an article's Markdown body without raw HTML, with safe links and images left out
import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { toSafeLink } from '../_lib/article-format';

function withoutNode<P extends { node?: unknown }>(props: P): Omit<P, 'node'> {
    const rest = { ...props };
    delete rest.node;
    return rest;
}

const components: Components = {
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
                    <span className="sr-only"> (mở trong tab mới)</span>
                </a>
            );
        }
        return (
            <a {...props} href={link.href}>
                {children}
            </a>
        );
    },
};

export function ArticleMarkdown({ content }: { content: string }) {
    return (
        <div className="article-prose">
            <Markdown
                remarkPlugins={[remarkGfm]}
                remarkRehypeOptions={{ footnoteLabel: 'Chú thích', footnoteBackLabel: 'Quay lại nội dung' }}
                skipHtml
                components={components}
            >
                {content}
            </Markdown>
        </div>
    );
}
